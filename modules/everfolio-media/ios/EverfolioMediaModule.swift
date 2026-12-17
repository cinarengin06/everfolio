import ExpoModulesCore
import AVFoundation
import Vision
import PDFKit
import ImageIO

public class EverfolioMediaModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EverfolioMedia")
    AsyncFunction("labels") { (uri:String) throws -> [String] in
      guard let url=URL(string:uri),url.isFileURL else {return []}
      let request = VNClassifyImageRequest()
      try VNImageRequestHandler(url:url, options:[:]).perform([request])
      return (request.results ?? []).filter { $0.confidence >= 0.35 }.prefix(8).map { $0.identifier }
    }
    AsyncFunction("recognize") { (uri: String) -> String in
      guard let url = URL(string: uri), url.isFileURL else { throw CocoaError(.fileReadUnknown) }
      func scan(_ handler: VNImageRequestHandler) throws -> String {
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        let supported = try request.supportedRecognitionLanguages()
        request.recognitionLanguages = ["tr-TR", "en-US"].filter { supported.contains($0) }
        request.usesLanguageCorrection = true
        try handler.perform([request])
        return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
      }
      if url.pathExtension.lowercased() == "pdf", let doc = PDFDocument(url: url) {
        var text = ""
        for i in 0..<min(4, doc.pageCount) {
          guard let page = doc.page(at:i) else { continue }
          if let raw = page.string, raw.count > 60 { text += raw + "\n" }
          else if let image = page.thumbnail(of:CGSize(width:1600,height:2000),for:.mediaBox).cgImage {
            text += try scan(VNImageRequestHandler(cgImage:image,options:[:])) + "\n"
          }
        }
        return String(text.prefix(10000))
      }
      return try scan(VNImageRequestHandler(url:url,options:[:]))
    }
    AsyncFunction("movie") { (uri: String, dest: String) async throws -> Void in
      guard let input = URL(string:uri), input.isFileURL, let url = URL(string:dest), url.isFileURL,
        let src = CGImageSourceCreateWithURL(input as CFURL,nil), CGImageSourceGetCount(src)>0 else {throw CocoaError(.fileReadUnknown)}
      let writer = try AVAssetWriter(outputURL:url,fileType:.mp4)
      let track = AVAssetWriterInput(mediaType:.video,outputSettings:[
        AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:360,AVVideoHeightKey:640])
      let adapter = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:track,sourcePixelBufferAttributes:[
        kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String:360,kCVPixelBufferHeightKey as String:640])
      guard writer.canAdd(track) else {throw CocoaError(.fileWriteUnknown)}
      writer.add(track)
      guard writer.startWriting() else {throw CocoaError(.fileWriteUnknown)}
      writer.startSession(atSourceTime:.zero)
      defer { if writer.status == .writing {writer.cancelWriting()} }
      var frame:Int64 = 0
      for i in 0..<CGImageSourceGetCount(src) {
        guard let image = CGImageSourceCreateImageAtIndex(src,i,nil), let pool = adapter.pixelBufferPool else {throw CocoaError(.fileReadUnknown)}
        var buffer:CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil,pool,&buffer)
        guard let pixel = buffer else {throw CocoaError(.fileWriteUnknown)}
        CVPixelBufferLockBaseAddress(pixel,[])
        let ctx = CGContext(data:CVPixelBufferGetBaseAddress(pixel),width:360,height:640,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(pixel),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue)
        ctx?.draw(image,in:CGRect(x:0,y:0,width:360,height:640))
        CVPixelBufferUnlockBaseAddress(pixel,[])
        guard ctx != nil else {throw CocoaError(.fileWriteUnknown)}
        let props = CGImageSourceCopyPropertiesAtIndex(src,i,nil) as? [String:Any]
        let gif = props?[kCGImagePropertyGIFDictionary as String] as? [String:Any]
        let seconds = gif?[kCGImagePropertyGIFDelayTime as String] as? Double ?? 3
        for _ in 0..<max(1,Int(seconds*12)) {
          let deadline = Date().addingTimeInterval(15)
          while !track.isReadyForMoreMediaData {
            guard writer.status == .writing, Date()<deadline else {throw CocoaError(.fileWriteUnknown)}
            try await Task.sleep(nanoseconds:5_000_000)
          }
          guard adapter.append(pixel,withPresentationTime:CMTime(value:frame,timescale:12)) else {throw CocoaError(.fileWriteUnknown)}
          frame += 1
        }
      }
      writer.endSession(atSourceTime:CMTime(value:frame,timescale:12))
      track.markAsFinished()
      await writer.finishWriting()
      guard writer.status == .completed else {throw CocoaError(.fileWriteUnknown)}
    }
  }
}
