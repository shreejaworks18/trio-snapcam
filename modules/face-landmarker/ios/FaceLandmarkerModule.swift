import ExpoModulesCore
import MediaPipeTasksVision
import UIKit

private let maxInferEdge: CGFloat = 1280

public class FaceLandmarkerModule: Module {
  private let inferQueue = DispatchQueue(label: "com.snapcam.facelandmarker")
  private var landmarker: FaceLandmarker?

  public func definition() -> ModuleDefinition {
    Name("FaceLandmarker")

    OnDestroy {
      self.inferQueue.sync {
        self.landmarker = nil
      }
    }

    AsyncFunction("detect") { (uri: String) -> [String: Any]? in
      let image = self.onMain { self.loadImage(uri: uri) }
      guard let image else {
        throw NSError(
          domain: "FaceLandmarker",
          code: 1,
          userInfo: [NSLocalizedDescriptionKey: "BAD_IMAGE"]
        )
      }
      return try self.inferQueue.sync {
        try self.runDetect(image: image)
      }
    }
  }

  private func onMain<T>(_ work: () -> T) -> T {
    if Thread.isMainThread {
      return work()
    }
    return DispatchQueue.main.sync(execute: work)
  }

  private func runDetect(image: UIImage) throws -> [String: Any]? {
    let detector = try getLandmarker()
    let mpImage = try MPImage(uiImage: image, orientation: .up)
    let result = try detector.detect(image: mpImage)
    guard let face = result.faceLandmarks.first else {
      return nil
    }
    var xy = [Double]()
    xy.reserveCapacity(face.count * 2)
    for landmark in face {
      xy.append(Double(landmark.x))
      xy.append(Double(landmark.y))
    }
    return ["xy": xy]
  }

  private func getLandmarker() throws -> FaceLandmarker {
    if let existing = landmarker {
      return existing
    }
    guard let modelPath = Self.modelPath() else {
      throw NSError(
        domain: "FaceLandmarker",
        code: 0,
        userInfo: [NSLocalizedDescriptionKey: "MISSING_MODEL"]
      )
    }
    let options = FaceLandmarkerOptions()
    options.runningMode = .image
    options.numFaces = 1
    options.minFaceDetectionConfidence = 0.5
    options.minFacePresenceConfidence = 0.5
    options.outputFaceBlendshapes = false
    options.outputFacialTransformationMatrixes = false
    options.baseOptions.modelAssetPath = modelPath
    options.baseOptions.delegate = .CPU
    let created = try FaceLandmarker(options: options)
    landmarker = created
    return created
  }

  private static func modelPath() -> String? {
    let fileName = "face_landmarker"
    let ext = "task"
    var seen = Set<ObjectIdentifier>()
    var bundles: [Bundle] = []

    func add(_ bundle: Bundle?) {
      guard let bundle else {
        return
      }
      if seen.insert(ObjectIdentifier(bundle)).inserted {
        bundles.append(bundle)
      }
    }

    add(Bundle.main)
    add(Bundle(for: FaceLandmarkerModule.self))
    Bundle.allBundles.forEach { add($0) }
    Bundle.allFrameworks.forEach { add($0) }

    for bundle in Array(bundles) {
      for name in ["FaceLandmarker", "FaceLandmarker_FaceLandmarker"] {
        if let url = bundle.url(forResource: name, withExtension: "bundle") {
          add(Bundle(url: url))
        }
      }
      if let nested = bundle.urls(forResourcesWithExtension: "bundle", subdirectory: nil) {
        nested.forEach { add(Bundle(url: $0)) }
      }
    }

    for bundle in bundles {
      if let path = bundle.path(forResource: fileName, ofType: ext) {
        return path
      }
      if let path = bundle.path(forResource: fileName, ofType: ext, inDirectory: "assets") {
        return path
      }
    }
    return nil
  }

  private func loadImage(uri: String) -> UIImage? {
    let path: String
    if let url = URL(string: uri), url.isFileURL {
      path = url.path
    } else if uri.hasPrefix("/") {
      path = uri
    } else {
      path = URL(fileURLWithPath: uri.replacingOccurrences(of: "file://", with: "")).path
    }
    guard let image = UIImage(contentsOfFile: path) else {
      return nil
    }
    return bakeForInference(image, maxEdge: maxInferEdge)
  }

  /// MediaPipe needs a CGImage in standard range. Wide-gamut library photos and GPU
  /// delegate on the simulator abort inside TFLite after the model finishes loading.
  private func bakeForInference(_ image: UIImage, maxEdge: CGFloat) -> UIImage? {
    let size = image.size
    guard size.width > 0, size.height > 0 else {
      return nil
    }
    let longest = max(size.width, size.height)
    let scale = longest > maxEdge ? maxEdge / longest : 1
    let target = CGSize(width: max(1, (size.width * scale).rounded()), height: max(1, (size.height * scale).rounded()))
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    format.preferredRange = .standard
    let baked = UIGraphicsImageRenderer(size: target, format: format).image { _ in
      image.draw(in: CGRect(origin: .zero, size: target))
    }
    guard baked.cgImage != nil else {
      return nil
    }
    return baked
  }
}
