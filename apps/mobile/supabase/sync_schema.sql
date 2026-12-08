create table if not exists public.sync_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision bigint not null default 0,
  progression jsonb not null default '{}'::jsonb,
  habits jsonb not null default '{}'::jsonb,
  personalization jsonb not null default jsonb_build_object(
    'version', 1,
    'lessons', '{}'::jsonb,
    'updatedAt', '1970-01-01T00:00:00.000Z'
  ),
  linked_keys text[] not null default '{}'::text[],
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.sync_state
  add column if not exists personalization jsonb not null default jsonb_build_object(
    'version', 1,
    'lessons', '{}'::jsonb,
    'updatedAt', '1970-01-01T00:00:00.000Z'
  );

alter table public.sync_state enable row level security;

grant select, insert, update on table public.sync_state to authenticated;

drop policy if exists "sync_state_select_own" on public.sync_state;
create policy "sync_state_select_own"
on public.sync_state
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "sync_state_insert_own" on public.sync_state;
create policy "sync_state_insert_own"
on public.sync_state
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "sync_state_update_own" on public.sync_state;
create policy "sync_state_update_own"
on public.sync_state
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.merge_progression_ledgers(p_left jsonb, p_right jsonb)
returns jsonb
language sql
immutable
as $$
  with lesson_keys as (
    select jsonb_object_keys(coalesce(p_left, '{}'::jsonb)) as key
    union
    select jsonb_object_keys(coalesce(p_right, '{}'::jsonb)) as key
  ),
  merged_rows as (
    select
      key,
      jsonb_build_object(
        'attempts',
        greatest(0, coalesce((coalesce(p_left, '{}'::jsonb) -> key ->> 'attempts')::integer, 0)) +
        greatest(0, coalesce((coalesce(p_right, '{}'::jsonb) -> key ->> 'attempts')::integer, 0)),
        'bestAccuracy',
        greatest(
          coalesce((coalesce(p_left, '{}'::jsonb) -> key ->> 'bestAccuracy')::numeric, 0),
          coalesce((coalesce(p_right, '{}'::jsonb) -> key ->> 'bestAccuracy')::numeric, 0)
        ),
        'passed',
        coalesce((coalesce(p_left, '{}'::jsonb) -> key ->> 'passed')::boolean, false) or
        coalesce((coalesce(p_right, '{}'::jsonb) -> key ->> 'passed')::boolean, false),
        'completedAt',
        case
          when coalesce(
            nullif(coalesce(p_left, '{}'::jsonb) -> key ->> 'completedAt', '')::timestamptz,
            '-infinity'::timestamptz
          ) >= coalesce(
            nullif(coalesce(p_right, '{}'::jsonb) -> key ->> 'completedAt', '')::timestamptz,
            '-infinity'::timestamptz
          )
            then coalesce(
              nullif(coalesce(p_left, '{}'::jsonb) -> key ->> 'completedAt', ''),
              nullif(coalesce(p_right, '{}'::jsonb) -> key ->> 'completedAt', ''),
              ''
            )
          else coalesce(
            nullif(coalesce(p_right, '{}'::jsonb) -> key ->> 'completedAt', ''),
            nullif(coalesce(p_left, '{}'::jsonb) -> key ->> 'completedAt', ''),
            ''
          )
        end
      ) as merged_value
    from lesson_keys
  )
  select coalesce(jsonb_object_agg(key, merged_value order by key), '{}'::jsonb)
  from merged_rows;
$$;

create or replace function public.merge_habit_payloads(p_left jsonb, p_right jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_left jsonb := coalesce(p_left, '{}'::jsonb);
  v_right jsonb := coalesce(p_right, '{}'::jsonb);
  v_left_updated_at timestamptz;
  v_right_updated_at timestamptz;
begin
  if v_left = '{}'::jsonb then
    return v_right;
  end if;

  if v_right = '{}'::jsonb then
    return v_left;
  end if;

  v_left_updated_at := nullif(v_left ->> 'updatedAt', '')::timestamptz;
  v_right_updated_at := nullif(v_right ->> 'updatedAt', '')::timestamptz;

  if coalesce(v_left_updated_at, '-infinity'::timestamptz) >
     coalesce(v_right_updated_at, '-infinity'::timestamptz) then
    return v_left;
  end if;

  if coalesce(v_left_updated_at, '-infinity'::timestamptz) <
     coalesce(v_right_updated_at, '-infinity'::timestamptz) then
    return v_right;
  end if;

  if v_left::text >= v_right::text then
    return v_left;
  end if;

  return v_right;
end;
$$;

create or replace function public.merge_personalization_exercise_counts(
  p_left jsonb,
  p_right jsonb
)
returns jsonb
language sql
immutable
as $$
  with keys as (
    select jsonb_object_keys(coalesce(p_left, '{}'::jsonb)) as key
    union
    select jsonb_object_keys(coalesce(p_right, '{}'::jsonb)) as key
  )
  select coalesce(
    jsonb_object_agg(
      key,
      greatest(0, coalesce((coalesce(p_left, '{}'::jsonb) ->> key)::integer, 0)) +
      greatest(0, coalesce((coalesce(p_right, '{}'::jsonb) ->> key)::integer, 0))
      order by key
    ) filter (
      where
        greatest(0, coalesce((coalesce(p_left, '{}'::jsonb) ->> key)::integer, 0)) +
        greatest(0, coalesce((coalesce(p_right, '{}'::jsonb) ->> key)::integer, 0)) > 0
    ),
    '{}'::jsonb
  )
  from keys;
$$;

create or replace function public.merge_shared_personalization(
  p_left jsonb,
  p_right jsonb
)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_left jsonb := coalesce(
    p_left,
    jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
  );
  v_right jsonb := coalesce(
    p_right,
    jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
  );
  v_lessons jsonb := '{}'::jsonb;
  v_lesson_key text;
  v_left_lesson jsonb;
  v_right_lesson jsonb;
  v_left_activity timestamptz;
  v_right_activity timestamptz;
  v_recent_hint_keys jsonb;
  v_total_mistakes integer;
  v_needs_work integer;
  v_updated_at timestamptz;
begin
  v_updated_at := greatest(
    coalesce(nullif(v_left ->> 'updatedAt', '')::timestamptz, '-infinity'::timestamptz),
    coalesce(nullif(v_right ->> 'updatedAt', '')::timestamptz, '-infinity'::timestamptz)
  );

  for v_lesson_key in
    select key
    from (
      select jsonb_object_keys(coalesce(v_left -> 'lessons', '{}'::jsonb)) as key
      union
      select jsonb_object_keys(coalesce(v_right -> 'lessons', '{}'::jsonb)) as key
    ) lesson_keys
    order by key
  loop
    v_left_lesson := coalesce(v_left -> 'lessons' -> v_lesson_key, '{}'::jsonb);
    v_right_lesson := coalesce(v_right -> 'lessons' -> v_lesson_key, '{}'::jsonb);
    v_left_activity := greatest(
      coalesce(nullif(v_left_lesson ->> 'lastMistakeAt', '')::timestamptz, '-infinity'::timestamptz),
      coalesce(nullif(v_left_lesson ->> 'lastNeedsWorkAt', '')::timestamptz, '-infinity'::timestamptz)
    );
    v_right_activity := greatest(
      coalesce(nullif(v_right_lesson ->> 'lastMistakeAt', '')::timestamptz, '-infinity'::timestamptz),
      coalesce(nullif(v_right_lesson ->> 'lastNeedsWorkAt', '')::timestamptz, '-infinity'::timestamptz)
    );
    v_total_mistakes :=
      greatest(0, coalesce((v_left_lesson ->> 'totalMistakes')::integer, 0)) +
      greatest(0, coalesce((v_right_lesson ->> 'totalMistakes')::integer, 0));
    v_needs_work :=
      greatest(0, coalesce((v_left_lesson ->> 'needsWorkSpeakingAttempts')::integer, 0)) +
      greatest(0, coalesce((v_right_lesson ->> 'needsWorkSpeakingAttempts')::integer, 0));

    select coalesce(jsonb_agg(value order by first_ordinal), '[]'::jsonb)
    into v_recent_hint_keys
    from (
      select value, min(ordinality) as first_ordinal
      from jsonb_array_elements_text(
        case
          when v_right_activity >= v_left_activity
            then coalesce(v_right_lesson -> 'recentHintKeys', '[]'::jsonb) ||
                 coalesce(v_left_lesson -> 'recentHintKeys', '[]'::jsonb)
          else coalesce(v_left_lesson -> 'recentHintKeys', '[]'::jsonb) ||
               coalesce(v_right_lesson -> 'recentHintKeys', '[]'::jsonb)
        end
      ) with ordinality as hint_values(value, ordinality)
      where value <> ''
      group by value
      order by first_ordinal
      limit 5
    ) deduped_hints;

    if v_total_mistakes > 0 or v_needs_work > 0 then
      v_lessons := jsonb_set(
        v_lessons,
        array[v_lesson_key],
        jsonb_build_object(
          'lessonId', v_lesson_key,
          'totalMistakes', v_total_mistakes,
          'lastMistakeAt',
            coalesce(
              case
                when coalesce(nullif(v_left_lesson ->> 'lastMistakeAt', '')::timestamptz, '-infinity'::timestamptz) >=
                     coalesce(nullif(v_right_lesson ->> 'lastMistakeAt', '')::timestamptz, '-infinity'::timestamptz)
                  then nullif(v_left_lesson ->> 'lastMistakeAt', '')
                else nullif(v_right_lesson ->> 'lastMistakeAt', '')
              end,
              nullif(v_left_lesson ->> 'lastMistakeAt', ''),
              nullif(v_right_lesson ->> 'lastMistakeAt', ''),
              null
            ),
          'byExerciseType',
            public.merge_personalization_exercise_counts(
              v_left_lesson -> 'byExerciseType',
              v_right_lesson -> 'byExerciseType'
            ),
          'recentHintKeys', v_recent_hint_keys,
          'needsWorkSpeakingAttempts', v_needs_work,
          'lastNeedsWorkAt',
            coalesce(
              case
                when coalesce(nullif(v_left_lesson ->> 'lastNeedsWorkAt', '')::timestamptz, '-infinity'::timestamptz) >=
                     coalesce(nullif(v_right_lesson ->> 'lastNeedsWorkAt', '')::timestamptz, '-infinity'::timestamptz)
                  then nullif(v_left_lesson ->> 'lastNeedsWorkAt', '')
                else nullif(v_right_lesson ->> 'lastNeedsWorkAt', '')
              end,
              nullif(v_left_lesson ->> 'lastNeedsWorkAt', ''),
              nullif(v_right_lesson ->> 'lastNeedsWorkAt', ''),
              null
            )
        ),
        true
      );
    end if;
  end loop;

  return jsonb_build_object(
    'version', 1,
    'lessons', v_lessons,
    'updatedAt',
      coalesce(
        to_char(v_updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        '1970-01-01T00:00:00.000Z'
      )
  );
end;
$$;

create or replace function public.pull_sync_state()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_state public.sync_state%rowtype;
begin
  if v_user_id is null then
    return jsonb_build_object('code', 'UNAUTHORIZED');
  end if;

  select *
  into v_state
  from public.sync_state
  where user_id = v_user_id;

  if not found then
    return jsonb_build_object('revision', null);
  end if;

  return jsonb_build_object(
    'revision', v_state.revision,
    'progression', v_state.progression,
    'habits', v_state.habits,
    'personalization', v_state.personalization
  );
end;
$$;

create or replace function public.push_sync_state(
  p_expected_revision bigint,
  p_progression jsonb,
  p_habits jsonb,
  p_personalization jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_state public.sync_state%rowtype;
begin
  if v_user_id is null then
    return jsonb_build_object('code', 'UNAUTHORIZED');
  end if;

  select *
  into v_state
  from public.sync_state
  where user_id = v_user_id
  for update;

  if not found then
    if p_expected_revision is not null then
      return jsonb_build_object('code', 'CONFLICT');
    end if;

    insert into public.sync_state (
      user_id,
      revision,
      progression,
      habits,
      personalization,
      updated_at
    )
    values (
      v_user_id,
      1,
      coalesce(p_progression, '{}'::jsonb),
      coalesce(p_habits, '{}'::jsonb),
      coalesce(
        p_personalization,
        jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
      ),
      timezone('utc', now())
    )
    returning *
    into v_state;

    return jsonb_build_object(
      'revision', v_state.revision,
      'progression', v_state.progression,
      'habits', v_state.habits,
      'personalization', v_state.personalization,
      'applied', true
    );
  end if;

  if v_state.revision is distinct from p_expected_revision then
    return jsonb_build_object(
      'code', 'CONFLICT',
      'revision', v_state.revision,
      'progression', v_state.progression,
      'habits', v_state.habits,
      'personalization', v_state.personalization
    );
  end if;

  update public.sync_state
  set
    revision = v_state.revision + 1,
    progression = coalesce(p_progression, '{}'::jsonb),
    habits = coalesce(p_habits, '{}'::jsonb),
    personalization = coalesce(
      p_personalization,
      jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
    ),
    updated_at = timezone('utc', now())
  where user_id = v_user_id
  returning *
  into v_state;

  return jsonb_build_object(
    'revision', v_state.revision,
    'progression', v_state.progression,
    'habits', v_state.habits,
    'personalization', v_state.personalization,
    'applied', true
  );
end;
$$;

create or replace function public.link_guest_state(
  p_guest_id text,
  p_idempotency_key text,
  p_progression jsonb,
  p_habits jsonb,
  p_personalization jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_link_key text := concat_ws(':', p_guest_id, p_idempotency_key);
  v_state public.sync_state%rowtype;
begin
  if v_user_id is null then
    return jsonb_build_object('code', 'UNAUTHORIZED');
  end if;

  select *
  into v_state
  from public.sync_state
  where user_id = v_user_id
  for update;

  if not found then
    insert into public.sync_state (
      user_id,
      revision,
      progression,
      habits,
      personalization,
      linked_keys,
      updated_at
    )
    values (
      v_user_id,
      1,
      coalesce(p_progression, '{}'::jsonb),
      coalesce(p_habits, '{}'::jsonb),
      coalesce(
        p_personalization,
        jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
      ),
      array[v_link_key],
      timezone('utc', now())
    )
    returning *
    into v_state;

    return jsonb_build_object(
      'revision', v_state.revision,
      'progression', v_state.progression,
      'habits', v_state.habits,
      'personalization', v_state.personalization,
      'linked', true
    );
  end if;

  if v_link_key = any(v_state.linked_keys) then
    return jsonb_build_object(
      'revision', v_state.revision,
      'progression', v_state.progression,
      'habits', v_state.habits,
      'personalization', v_state.personalization,
      'linked', false
    );
  end if;

  update public.sync_state
  set
    revision = v_state.revision + 1,
    progression = public.merge_progression_ledgers(
      v_state.progression,
      coalesce(p_progression, '{}'::jsonb)
    ),
    habits = public.merge_habit_payloads(
      v_state.habits,
      coalesce(p_habits, '{}'::jsonb)
    ),
    personalization = public.merge_shared_personalization(
      v_state.personalization,
      coalesce(
        p_personalization,
        jsonb_build_object('version', 1, 'lessons', '{}'::jsonb, 'updatedAt', '1970-01-01T00:00:00.000Z')
      )
    ),
    linked_keys = array_append(v_state.linked_keys, v_link_key),
    updated_at = timezone('utc', now())
  where user_id = v_user_id
  returning *
  into v_state;

  return jsonb_build_object(
    'revision', v_state.revision,
    'progression', v_state.progression,
    'habits', v_state.habits,
    'personalization', v_state.personalization,
    'linked', true
  );
end;
$$;

grant execute on function public.pull_sync_state() to authenticated;
grant execute on function public.push_sync_state(bigint, jsonb, jsonb, jsonb) to authenticated;
grant execute on function public.link_guest_state(text, text, jsonb, jsonb, jsonb) to authenticated;
