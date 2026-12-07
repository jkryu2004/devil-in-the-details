// Recolours a grayscale minigame icon into brand colours. Your original drawing is left untouched.
// Usage: swift tools/color-icon.swift in.png out.png fill=#E7E9D6 0=#2C1A55 94=#4A58D3 184=#849CF4 ...
//   N=#hex  : pixels whose grey level is nearest N (0 = black … 255 = white) become that colour
//   fill=#hex : transparent areas fully enclosed by the drawing (eyes, windows, pages) get this colour; leave out for none
//   keep : pixels you drew in colour (not grey) stay exactly as drawn, e.g. the green flashlight beam
// The empty margin around the drawing is cropped off, so the game can scale the drawing itself to fill its maze square.
import Foundation; import CoreGraphics; import ImageIO; import UniformTypeIdentifiers
let a = CommandLine.arguments
func hex(_ s: String) -> (UInt8, UInt8, UInt8) { let v = UInt32(s.dropFirst(), radix: 16)!; return (UInt8(v >> 16), UInt8((v >> 8) & 255), UInt8(v & 255)) }
var map: [(Int, (UInt8, UInt8, UInt8))] = []; var fill: (UInt8, UInt8, UInt8)? = nil; var keep = false
for arg in a.dropFirst(3) { if arg == "keep" { keep = true; continue }; let p = arg.split(separator: "="); if p[0] == "fill" { fill = hex(String(p[1])) } else { map.append((Int(p[0])!, hex(String(p[1])))) } }
let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, nil)!
let img = CGImageSourceCreateImageAtIndex(src, 0, nil)!
let w = img.width, h = img.height
var b = [UInt8](repeating: 0, count: w * h * 4)
let ctx = CGContext(data: &b, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
var solid = [Bool](repeating: false, count: w * h)
for i in 0..<(w * h) {
  if b[i * 4 + 3] < 128 { b[i*4] = 0; b[i*4+1] = 0; b[i*4+2] = 0; b[i*4+3] = 0; continue }
  solid[i] = true
  let mx = max(b[i*4], b[i*4+1], b[i*4+2]), mn = min(b[i*4], b[i*4+1], b[i*4+2])
  if keep && mx - mn > 8 { b[i*4+3] = 255; continue }   // drawn in colour: leave it
  let g = (Int(b[i*4]) + Int(b[i*4+1]) + Int(b[i*4+2])) / 3
  let c = map.min { abs($0.0 - g) < abs($1.0 - g) }!.1
  b[i*4] = c.0; b[i*4+1] = c.1; b[i*4+2] = c.2; b[i*4+3] = 255
}
if let f = fill {   // flood the outside from the edges; any empty pixel it can't reach is enclosed
  var outside = [Bool](repeating: false, count: w * h); var st: [Int] = []
  for x in 0..<w { st.append(x); st.append((h - 1) * w + x) }; for y in 0..<h { st.append(y * w); st.append(y * w + w - 1) }
  while let i = st.popLast() { if solid[i] || outside[i] { continue }; outside[i] = true; let x = i % w, y = i / w
    if x > 0 { st.append(i - 1) }; if x < w - 1 { st.append(i + 1) }; if y > 0 { st.append(i - w) }; if y < h - 1 { st.append(i + w) } }
  for i in 0..<(w * h) where !solid[i] && !outside[i] { b[i*4] = f.0; b[i*4+1] = f.1; b[i*4+2] = f.2; b[i*4+3] = 255 }
}
var x0 = w, y0 = h, x1 = -1, y1 = -1
for y in 0..<h { for x in 0..<w where b[(y * w + x) * 4 + 3] > 0 { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) } }
let full = CGContext(data: &b, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!.makeImage()!
let out = x1 < 0 ? full : full.cropping(to: CGRect(x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1))!
let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dst, out, nil); CGImageDestinationFinalize(dst)
