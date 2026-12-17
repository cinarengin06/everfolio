Pod::Spec.new do |s|
  s.name = 'EverfolioMedia'
  s.version = '1.0.0'
  s.summary = 'Local Everfolio rendering and recognition'
  s.homepage = 'https://github.com/cinarengin06/everfolio'
  s.author = 'Everfolio'
  s.license = 'Private'
  s.platform = :ios, '16.4'
  s.source = { :git => 'https://github.com/cinarengin06/everfolio.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision', 'AVFoundation', 'PDFKit', 'ImageIO'
  s.source_files = '*.swift'
end
