 require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'FaceLandmarker'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = 'Expo native module that runs MediaPipe Face Landmarker on still photos.'
  s.license        = package['license']
  s.author         = 'snapcam'
  s.homepage       = 'https://github.com/expo/expo'
  s.platforms      = { :ios => '15.5' }
  s.swift_version  = '5.4'
  s.source         = { git: 'https://github.com/expo/expo.git', tag: "sdk-#{s.version}" }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'MediaPipeTasksVision', '0.10.14'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
  s.source_files = '*.{h,m,swift}'
  # Pod root is this ios/ folder. Files outside it (../assets) are ignored by CocoaPods.
  s.prepare_command = <<-CMD
    cp -f "#{File.join(__dir__, '..', 'assets', 'face_landmarker.task')}" "#{File.join(__dir__, 'face_landmarker.task')}"
  CMD
  s.resource_bundles = {
    'FaceLandmarker' => ['face_landmarker.task']
  }
end
