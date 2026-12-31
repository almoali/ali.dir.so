import SwiftUI
import Capacitor
import UserNotifications
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MainViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The addresses of the website do not end in ".html". This finds the file in the app for an address, as PagePath.java does on Android.
struct Pages: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if path.isEmpty || path == "/" { return basePath + "/index.html" }
        let last = path.split(separator: "/", omittingEmptySubsequences: false).last ?? ""
        if last.contains(".") { return basePath + path }
        // iOS hands over "/ar/" as "/ar", so a page is looked for first, then the start page of a folder.
        let name = path.hasSuffix("/") ? String(path.dropLast()) : path
        let page = [name + ".html", name + "/index.html"].first { FileManager.default.fileExists(atPath: basePath + $0) }
        return basePath + (page ?? "/404.html")
    }
}

class MainViewController: CAPBridgeViewController {
    override func router() -> Router { Pages() }

    override func capacitorDidLoad() {
        #if DEBUG
        // Test builds only: a script given by the test on this computer runs on every page. See app/test/ios.mjs.
        if let file = ProcessInfo.processInfo.environment["ADS_TEST"], let script = try? String(contentsOfFile: file, encoding: .utf8) {
            webView?.configuration.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
            // Nobody can tap "Allow" in the test, so it takes the quiet permission that iOS gives without a question.
            UNUserNotificationCenter.current().requestAuthorization(options: [.provisional, .alert, .sound]) { _, _ in }
        }
        #endif
    }
}
