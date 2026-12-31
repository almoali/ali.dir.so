package so.dir.ali.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.util.Map;

/** Opens the pages of the website from the files in the app, at the same addresses. */
final class Pages extends BridgeWebViewClient {

    private final AssetManager files;
    private final String host;
    private final Ended ended;

    /** Told when the process that draws the pages has ended. Answers whether the app goes on. */
    interface Ended {
        boolean at(String page, boolean crashed);
    }

    Pages(Bridge bridge, AssetManager files, Ended ended) {
        super(bridge);
        this.files = files;
        this.ended = ended;
        this.host = bridge.getHost();
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri asked = request.getUrl();
        if (!host.equals(asked.getHost()) || !"GET".equalsIgnoreCase(request.getMethod())) return super.shouldInterceptRequest(view, request);
        String file = PagePath.of(asked.getPath(), this::exists);
        return super.shouldInterceptRequest(view, file.equals(asked.getPath()) ? request : new Renamed(request, asked.buildUpon().path(file).build()));
    }

    @Override
    public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
        super.onRenderProcessGone(view, detail);
        return ended.at(view.getUrl(), detail.didCrash());
    }

    private boolean exists(String page) {
        try {
            files.open("public" + page).close();
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private record Renamed(WebResourceRequest from, Uri url) implements WebResourceRequest {
        @Override
        public Uri getUrl() {
            return url;
        }

        @Override
        public boolean isForMainFrame() {
            return from.isForMainFrame();
        }

        @Override
        public boolean isRedirect() {
            return from.isRedirect();
        }

        @Override
        public boolean hasGesture() {
            return from.hasGesture();
        }

        @Override
        public String getMethod() {
            return from.getMethod();
        }

        @Override
        public Map<String, String> getRequestHeaders() {
            return from.getRequestHeaders();
        }
    }
}
