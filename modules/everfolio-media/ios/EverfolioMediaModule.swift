import UIKit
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
    AsyncFunction("addSoundtrack") { (movie: String, song: String, destination: String) async throws -> Void in
      guard let videoURL = URL(string: movie), videoURL.isFileURL,
            let audioURL = URL(string: song), audioURL.isFileURL,
            let target = URL(string: destination), target.isFileURL else { throw CocoaError(.fileReadUnknown) }
      let video = AVURLAsset(url: videoURL)
      let music = AVURLAsset(url: audioURL)
      let composition = AVMutableComposition()
      guard let source = try await video.loadTracks(withMediaType: .video).first,
            let audio = try await music.loadTracks(withMediaType: .audio).first,
            let picture = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
            let sound = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)
      else { throw CocoaError(.fileReadCorruptFile) }
      let duration = try await video.load(.duration)
      let range = try await audio.load(.timeRange)
      guard duration.isNumeric, range.duration.isNumeric, range.duration.seconds >= 0.25 else { throw CocoaError(.fileReadCorruptFile) }
      try picture.insertTimeRange(CMTimeRange(start: .zero, duration: duration), of: source, at: .zero)
      var start = CMTime.zero
      while start < duration {
        let length = CMTimeMinimum(range.duration, CMTimeSubtract(duration, start))
        try sound.insertTimeRange(CMTimeRange(start: range.start, duration: length), of: audio, at: start)
        start = CMTimeAdd(start, length)
      }
      let mix = AVMutableAudioMix()
      let volume = AVMutableAudioMixInputParameters(track: sound)
      let fade = CMTime(seconds: min(0.8, duration.seconds / 3), preferredTimescale: 600)
      volume.setVolumeRamp(fromStartVolume: 0, toEndVolume: 0.55, timeRange: CMTimeRange(start: .zero, duration: fade))
      volume.setVolumeRamp(fromStartVolume: 0.55, toEndVolume: 0, timeRange: CMTimeRange(start: CMTimeSubtract(duration, fade), duration: fade))
      mix.inputParameters = [volume]
      guard let exporter = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetHighestQuality) else { throw CocoaError(.fileWriteUnknown) }
      exporter.audioMix = mix
      exporter.outputURL = target
      exporter.outputFileType = .mp4
      await exporter.export()
      guard exporter.status == .completed else { throw CocoaError(.fileWriteUnknown) }
    }
    AsyncFunction("renderReel") { (pages: [[String:String]], dest: String) async throws -> Void in
      guard let url = URL(string:dest), url.isFileURL, !pages.isEmpty else {throw CocoaError(.fileReadUnknown)}
      let writer = try AVAssetWriter(outputURL:url,fileType:.mp4)
      let track = AVAssetWriterInput(mediaType:.video,outputSettings:[
        AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:1080,AVVideoHeightKey:1920,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:8_000_000, AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey:30]])
      let adapter = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:track,sourcePixelBufferAttributes:[
        kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String:1080,kCVPixelBufferHeightKey as String:1920])
      guard writer.canAdd(track) else {throw CocoaError(.fileWriteUnknown)}
      writer.add(track)
      guard writer.startWriting() else {throw CocoaError(.fileWriteUnknown)}
      writer.startSession(atSourceTime:.zero)
      defer { if writer.status == .writing {writer.cancelWriting()} }
      var frame:Int64 = 0
      for page in pages {
        guard let pool = adapter.pixelBufferPool else {throw CocoaError(.fileWriteUnknown)}
        let pixel = try autoreleasepool { () throws -> CVPixelBuffer in
          var buffer:CVPixelBuffer?
          CVPixelBufferPoolCreatePixelBuffer(nil,pool,&buffer)
          guard let pixel = buffer else {throw CocoaError(.fileWriteUnknown)}
          CVPixelBufferLockBaseAddress(pixel,[])
          defer {CVPixelBufferUnlockBaseAddress(pixel,[])}
          guard let ctx = CGContext(data:CVPixelBufferGetBaseAddress(pixel),width:1080,height:1920,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(pixel),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue) else {throw CocoaError(.fileWriteUnknown)}
          ctx.translateBy(x:0,y:1920)
          ctx.scaleBy(x:1,y:-1)
          ctx.interpolationQuality = .high
          UIGraphicsPushContext(ctx)
          defer {UIGraphicsPopContext()}
          func color(_ key:String)->UIColor {
            let n = Int((page[key] ?? "").dropFirst(),radix:16) ?? 0
            return UIColor(red:CGFloat((n>>16)&255)/255, green:CGFloat((n>>8)&255)/255, blue:CGFloat(n&255)/255, alpha:1)
          }
          color("cover").setFill()
          UIRectFill(CGRect(x:0,y:0,width:1080,height:1920))
          func label(_ key:String,_ y:CGFloat,_ size:CGFloat,_ height:CGFloat,_ bold:Bool=false,_ tint:String="ink"){
            let style = NSMutableParagraphStyle()
            style.lineBreakMode = .byWordWrapping
            style.lineSpacing = 6
            let attrs:[NSAttributedString.Key:Any] = [.foregroundColor:color(tint),.font:UIFont.systemFont(ofSize:size,weight:bold ? .bold : .regular),.paragraphStyle:style]
            ((page[key] ?? "") as NSString).draw(with:CGRect(x:66,y:y,width:948,height:height),options:[.usesLineFragmentOrigin,.truncatesLastVisibleLine],attributes:attrs,context:nil)
          }
          label("album",80,42,108,true,"accent")
          var top:CGFloat=410
          if let raw=page["photo"], !raw.isEmpty {
            guard let data=Data(base64Encoded:raw),let image=UIImage(data:data) else {throw CocoaError(.fileReadCorruptFile)}
            let ratio=min(1080/image.size.width,960/image.size.height)
            let w=image.size.width*ratio, h=image.size.height*ratio
            image.draw(in:CGRect(x:(1080-w)/2,y:196+(960-h)/2,width:w,height:h))
            top=1200
          }
          label("date",top,35,54,true,"accent")
          label("title",top+70,62,165,true)
          label("body",top+245,42,1700-top-245)
          label("tags",1732,34,92,true,"accent")
          return pixel
        }
        let seconds = (page["photo"] ?? "").isEmpty ? 5 : 4
        for _ in 0..<(seconds*30) {
          let deadline = Date().addingTimeInterval(15)
          while !track.isReadyForMoreMediaData {
            guard writer.status == .writing, Date()<deadline else {throw CocoaError(.fileWriteUnknown)}
            try await Task.sleep(nanoseconds:5_000_000)
          }
          guard adapter.append(pixel,withPresentationTime:CMTime(value:frame,timescale:30)) else {throw CocoaError(.fileWriteUnknown)}
          frame += 1
        }
      }
      writer.endSession(atSourceTime:CMTime(value:frame,timescale:30))
      track.markAsFinished()
      await writer.finishWriting()
      guard writer.status == .completed else {throw CocoaError(.fileWriteUnknown)}
    }
  }
}
