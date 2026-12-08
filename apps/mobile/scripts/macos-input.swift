import ApplicationServices
import Foundation

enum InputError: Error {
  case invalidArguments(String)
  case eventSourceUnavailable
  case eventCreationFailed(String)
}

func makeEventSource() throws -> CGEventSource {
  guard let source = CGEventSource(stateID: .combinedSessionState) else {
    throw InputError.eventSourceUnavailable
  }

  source.localEventsSuppressionInterval = 0
  return source
}

func makeMouseEvent(
  source: CGEventSource,
  type: CGEventType,
  point: CGPoint,
  button: CGMouseButton = .left
) throws -> CGEvent {
  guard let event = CGEvent(mouseEventSource: source, mouseType: type, mouseCursorPosition: point, mouseButton: button) else {
    throw InputError.eventCreationFailed("mouse \(type.rawValue)")
  }

  return event
}

func postClick(at point: CGPoint) throws {
  let source = try makeEventSource()
  CGWarpMouseCursorPosition(point)
  CGAssociateMouseAndMouseCursorPosition(1)
  try makeMouseEvent(source: source, type: .mouseMoved, point: point).post(tap: .cghidEventTap)
  usleep(40_000)
  try makeMouseEvent(source: source, type: .leftMouseDown, point: point).post(tap: .cghidEventTap)
  usleep(40_000)
  try makeMouseEvent(source: source, type: .leftMouseUp, point: point).post(tap: .cghidEventTap)
}

func postDrag(from start: CGPoint, to end: CGPoint, steps: Int) throws {
  let source = try makeEventSource()
  let safeSteps = max(steps, 2)

  CGWarpMouseCursorPosition(start)
  CGAssociateMouseAndMouseCursorPosition(1)
  try makeMouseEvent(source: source, type: .mouseMoved, point: start).post(tap: .cghidEventTap)
  usleep(40_000)
  try makeMouseEvent(source: source, type: .leftMouseDown, point: start).post(tap: .cghidEventTap)

  for step in 1...safeSteps {
    let progress = CGFloat(step) / CGFloat(safeSteps)
    let nextPoint = CGPoint(
      x: start.x + ((end.x - start.x) * progress),
      y: start.y + ((end.y - start.y) * progress)
    )
    try makeMouseEvent(source: source, type: .leftMouseDragged, point: nextPoint).post(tap: .cghidEventTap)
    usleep(16_000)
  }

  usleep(40_000)
  try makeMouseEvent(source: source, type: .leftMouseUp, point: end).post(tap: .cghidEventTap)
}

func postText(_ text: String) throws {
  let source = try makeEventSource()

  for scalar in text.unicodeScalars {
    var value = UInt16(scalar.value)

    guard let keyDown = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: true),
          let keyUp = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: false) else {
      throw InputError.eventCreationFailed("keyboard text")
    }

    keyDown.keyboardSetUnicodeString(stringLength: 1, unicodeString: &value)
    keyUp.keyboardSetUnicodeString(stringLength: 1, unicodeString: &value)
    keyDown.post(tap: .cghidEventTap)
    usleep(12_000)
    keyUp.post(tap: .cghidEventTap)
    usleep(12_000)
  }
}

func postKeyCode(_ code: Int64) throws {
  let source = try makeEventSource()
  let keyCode = CGKeyCode(code)

  guard let keyDown = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: true),
        let keyUp = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: false) else {
    throw InputError.eventCreationFailed("keyboard code \(code)")
  }

  keyDown.post(tap: .cghidEventTap)
  usleep(20_000)
  keyUp.post(tap: .cghidEventTap)
}

func parsePoint(_ x: String, _ y: String) throws -> CGPoint {
  guard let xValue = Double(x), let yValue = Double(y) else {
    throw InputError.invalidArguments("Expected numeric x and y coordinates.")
  }

  return CGPoint(x: xValue, y: yValue)
}

do {
  let args = Array(CommandLine.arguments.dropFirst())

  guard let command = args.first else {
    throw InputError.invalidArguments("Usage: macos-input.swift <click|drag|text|keycode> ...")
  }

  switch command {
  case "click":
    guard args.count == 3 else {
      throw InputError.invalidArguments("Usage: click <x> <y>")
    }
    try postClick(at: try parsePoint(args[1], args[2]))
  case "drag":
    guard args.count == 5 || args.count == 6 else {
      throw InputError.invalidArguments("Usage: drag <x1> <y1> <x2> <y2> [steps]")
    }
    let start = try parsePoint(args[1], args[2])
    let end = try parsePoint(args[3], args[4])
    let steps = args.count == 6 ? Int(args[5]) ?? 24 : 24
    try postDrag(from: start, to: end, steps: steps)
  case "text":
    guard args.count >= 2 else {
      throw InputError.invalidArguments("Usage: text <string>")
    }
    try postText(args.dropFirst().joined(separator: " "))
  case "keycode":
    guard args.count == 2, let code = Int64(args[1]) else {
      throw InputError.invalidArguments("Usage: keycode <code>")
    }
    try postKeyCode(code)
  default:
    throw InputError.invalidArguments("Unknown command: \(command)")
  }
} catch {
  fputs("\(error)\n", stderr)
  exit(1)
}
