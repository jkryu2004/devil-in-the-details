import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
import CoreText

typealias RGB = (Int, Int, Int)
let INK: RGB = (33,19,39), DV: RGB = (45,24,86), VI: RGB = (75,36,144), BL: RGB = (61,78,212), SKY: RGB = (153,198,255), LIME: RGB = (159,210,50)
let BRICK_D: RGB = (62,32,118), BRICK_S: RGB = (128,168,246)

let a = CommandLine.arguments
let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, nil)!
let img = CGImageSourceCreateImageAtIndex(src, 0, nil)!
let W = img.width, H = img.height
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
func ctxMake() -> CGContext {
  let c = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W*4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  return c
}
let base = ctxMake(); base.draw(img, in: CGRect(x: 0, y: 0, width: W, height: H))
let bp = base.data!.bindMemory(to: UInt8.self, capacity: W*H*4)
let orig = Array(UnsafeBufferPointer(start: bp, count: W*H*4))   // memory row 0 = top of image

// a feature layer in top-left coordinates
func layer(_ draw: (CGContext) -> Void) -> CGContext {
  let c = ctxMake()
  c.translateBy(x: 0, y: CGFloat(H)); c.scaleBy(x: 1, y: -1)
  c.setShouldAntialias(false); c.setAllowsAntialiasing(false)
  draw(c); return c
}
func near(_ i: Int, _ cols: [RGB]) -> Bool {
  if cols.isEmpty { return true }                      // [] = draw over everything (objects in front)
  let r = Int(orig[i]), g = Int(orig[i+1]), b = Int(orig[i+2])
  for c in cols { if abs(r-c.0) + abs(g-c.1) + abs(b-c.2) < 24 { return true } }
  return false
}
// paint the layer's colour onto the scene, only where the ORIGINAL pixel is one of `onto`
func apply(_ L: CGContext, onto: [RGB]) {
  let lp = L.data!.bindMemory(to: UInt8.self, capacity: W*H*4)
  for i in stride(from: 0, to: W*H*4, by: 4) where lp[i+3] > 127 && near(i, onto) {
    bp[i] = lp[i]; bp[i+1] = lp[i+1]; bp[i+2] = lp[i+2]; bp[i+3] = 255
  }
}
func col(_ c: RGB) -> CGColor { CGColor(colorSpace: cs, components: [CGFloat(c.0)/255, CGFloat(c.1)/255, CGFloat(c.2)/255, 1])! }
func poly(_ c: CGContext, _ p: [(Double, Double)], _ fill: RGB) {
  c.setFillColor(col(fill)); c.beginPath(); c.move(to: CGPoint(x: p[0].0, y: p[0].1)); for q in p.dropFirst() { c.addLine(to: CGPoint(x: q.0, y: q.1)) }; c.closePath(); c.fillPath()
}
func lines(_ c: CGContext, _ p: [(Double, Double)], _ w: Double, _ s: RGB) {
  c.setStrokeColor(col(s)); c.setLineWidth(CGFloat(w)); c.setLineJoin(.miter); c.setLineCap(.square)
  c.beginPath(); c.move(to: CGPoint(x: p[0].0, y: p[0].1)); for q in p.dropFirst() { c.addLine(to: CGPoint(x: q.0, y: q.1)) }; c.strokePath()
}
// text centred at (cx,cy), cap height ~h, sheared so baselines follow slope k (dy/dx), optional extra letter spacing
func text(_ c: CGContext, _ s: String, font: String, h: Double, cx: Double, cy: Double, k: Double, color: RGB, track: Double = 0, stretchX: Double = 1) {
  let f = CTFontCreateWithName(font as CFString, CGFloat(h / 0.96), nil)
  let attr = NSAttributedString(string: s, attributes: [kCTFontAttributeName as NSAttributedString.Key: f, kCTForegroundColorAttributeName as NSAttributedString.Key: col(color), kCTKernAttributeName as NSAttributedString.Key: track])
  let line = CTLineCreateWithAttributedString(attr)
  let b = CTLineGetImageBounds(line, c)
  c.saveGState()
  c.translateBy(x: CGFloat(cx), y: CGFloat(cy))
  c.concatenate(CGAffineTransform(a: 1, b: CGFloat(k), c: 0, d: 1, tx: 0, ty: 0))   // shear: y += k*x
  c.scaleBy(x: CGFloat(stretchX), y: -1)
  c.textMatrix = .identity
  c.textPosition = CGPoint(x: -b.midX, y: -b.midY)
  CTLineDraw(line, c)
  c.restoreGState()
}
var seed: UInt64 = 7
func rnd() -> Double { seed = seed &* 6364136223846793005 &+ 1442695040888963407; return Double(seed >> 33) / Double(1 << 31) }
// pixel-art brick suggestion: brick outlines near (cx,cy), thinning out with distance
func bricks(_ c: CGContext, cx: Double, cy: Double, r: Double, bw: Double, bh: Double, t: Double, slope: Double, color: RGB) {
  var y = cy - r; var row = 0
  while y < cy + r {
    var x = cx - r - (row % 2 == 0 ? 0 : bw / 2)
    while x < cx + r {
      let d = hypot((x + bw/2 - cx) / r, (y + bh/2 - cy) / r)
      if d < 1 && rnd() > d * 0.9 {
        let y0 = y + slope * (x - cx)
        // mortar: top edge + right edge of the brick (an "L"), like hand-placed pixel bricks
        poly(c, [(x, y0), (x+bw, y0+slope*bw), (x+bw, y0+slope*bw+t), (x, y0+t)], color)
        poly(c, [(x+bw-t, y0+slope*bw), (x+bw, y0+slope*bw), (x+bw, y0+slope*bw+bh), (x+bw-t, y0+slope*bw+bh)], color)
      }
      x += bw
    }
    y += bh; row += 1
  }
}

// 1. bricks on the dark tower (left) — only on its dark-violet wall, never over the ink windows
apply(layer { c in
  bricks(c, cx: 120, cy: 150, r: 190, bw: 72, bh: 36, t: 10, slope: 0, color: BRICK_D)
  bricks(c, cx: 590, cy: 460, r: 170, bw: 72, bh: 36, t: 10, slope: 0, color: BRICK_D)
  bricks(c, cx: 780, cy: 60, r: 150, bw: 72, bh: 36, t: 10, slope: 0, color: BRICK_D)
}, onto: [DV])
// 2. bricks on the pale wall of the centre building
apply(layer { c in
  bricks(c, cx: 1840, cy: 170, r: 170, bw: 80, bh: 40, t: 10, slope: -0.03, color: BRICK_S)
  bricks(c, cx: 1990, cy: 640, r: 160, bw: 80, bh: 40, t: 10, slope: -0.03, color: BRICK_S)
  bricks(c, cx: 975, cy: 300, r: 140, bw: 80, bh: 40, t: 10, slope: -0.03, color: BRICK_S)
}, onto: [SKY])
// 6. half-drawn blinds in the upper windows
apply(layer { c in
  var y = 40.0
  while y < 230 { poly(c, [(1060, y), (1720, y - 0.11*660), (1720, y - 0.11*660 + 12), (1060, y + 12)], VI); y += 34 }
  poly(c, [(1060, 246), (1720, 246 - 0.11*660), (1720, 246 - 0.11*660 + 18), (1060, 264)], VI)   // bottom rail
}, onto: [DV])
// 8. street: manhole cover + a couple of cracks
apply(layer { c in
  c.setFillColor(col(VI)); c.fillEllipse(in: CGRect(x: 1390, y: 1636, width: 330, height: 86))
  c.setFillColor(col(DV)); c.fillEllipse(in: CGRect(x: 1406, y: 1646, width: 298, height: 66))
  var x = 1440.0; while x < 1680 { lines(c, [(x, 1660), (x + 10, 1700)], 9, VI); x += 44 }
  lines(c, [(160, 1700), (230, 1760), (215, 1830), (300, 1890)], 10, DV)
  lines(c, [(230, 1760), (330, 1772)], 9, DV)
  lines(c, [(2150, 1900), (2240, 1940), (2330, 1932), (2400, 1975)], 10, DV)
}, onto: [INK])

// 9. right building: window dividers in the big upper window (behind your reflections)
apply(layer { c in
  poly(c, [(2468, 500), (2484, 498), (2484, 950), (2468, 952)], BL)                       // centre mullion
  poly(c, [(2175, 640), (2800, 596), (2800, 610), (2175, 654)], BL)                       // transom
  poly(c, [(2468, 1035), (2484, 1036), (2484, 1452), (2468, 1450)], BL)                   // lower window mullion
}, onto: [SKY])
// 10. drainpipe down the blue post, with pale brackets
apply(layer { c in
  poly(c, [(2084, 512), (2104, 512), (2104, 1600), (2084, 1600)], DV)
  var y = 520.0; while y < 1560 { poly(c, [(2074, y), (2114, y), (2114, y + 14), (2074, y + 14)], VI); y += 240 }
}, onto: [BL])
// 11. drop ladder hanging from the fire escape
apply(layer { c in
  poly(c, [(2318, 360), (2332, 360), (2332, 800), (2318, 800)], DV)
  poly(c, [(2398, 352), (2412, 352), (2412, 792), (2398, 792)], DV)
  var y = 410.0; while y < 790 { poly(c, [(2318, y), (2412, y - 6), (2412, y + 6), (2318, y + 12)], DV); y += 52 }
}, onto: [])
// 12. window AC unit under the upper window
apply(layer { c in
  poly(c, [(2556, 930), (2716, 922), (2716, 1024), (2556, 1034)], DV)
  var y = 950.0; while y < 1010 { poly(c, [(2576, y), (2696, y - 6), (2696, y + 2), (2576, y + 8)], VI); y += 18 }
  poly(c, [(2556, 1034), (2716, 1024), (2716, 1032), (2556, 1042)], BL)
}, onto: [])
// 13. brick patches on the blue base of the right building (slightly darker blue)
apply(layer { c in
  bricks(c, cx: 2380, cy: 1560, r: 130, bw: 80, bh: 40, t: 10, slope: 0.06, color: (50, 62, 178))
  bricks(c, cx: 2700, cy: 1660, r: 110, bw: 80, bh: 40, t: 10, slope: 0.06, color: (50, 62, 178))
}, onto: [BL])

let out = base.makeImage()!
let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dst, out, nil); CGImageDestinationFinalize(dst)
// sanity: how many pixels changed
var changed = 0; for i in stride(from: 0, to: W*H*4, by: 4) where bp[i] != orig[i] || bp[i+1] != orig[i+1] || bp[i+2] != orig[i+2] { changed += 1 }
print("changed px:", changed, "of", W*H)
