package so.dir.ali.app;

import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final long SOON = 15_000;
    private static String again;
    private static long last;
    private static int times;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Built again by Android: the link that once opened the app was already followed.
        if (savedInstanceState != null) setIntent(new Intent(this, MainActivity.class));
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Android's web view is missing, switched off or just being updated. The screen says so (no_webview.xml).
        if (getBridge() == null) return;
        getBridge().setWebViewClient(new Pages(getBridge(), getAssets(), this::reopen));
        if (again != null) getBridge().getWebView().loadUrl(again);
        again = null;
    }

    /**
     * Android ends the process that draws the pages when memory is short, and that process can crash. The app then
     * opens the same page again instead of closing. If that ends it again at once, it opens the start page.
     */
    private boolean reopen(String page, boolean crashed) {
        long now = SystemClock.elapsedRealtime();
        times = last > 0 && now - last < SOON ? times + 1 : 1;
        last = now;
        Log.w("ADS", "The process that draws the pages ended" + (crashed ? " by a crash." : " for memory."));
        if (times > 3) return false;
        again = times == 1 && page != null && page.startsWith(getBridge().getLocalUrl() + "/") ? page : null;
        recreate();
        return true;
    }
}
