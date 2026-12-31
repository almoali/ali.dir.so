package so.dir.ali.app;

import static org.junit.Assert.assertEquals;

import java.util.Set;
import org.junit.Test;

public class PagePathTest {

    private static final Set<String> FILES = Set.of("/prayer.html", "/ar/index.html", "/ar/prayer.html", "/surahs/2.html", "/404.html");

    private static String of(String path) {
        return PagePath.of(path, FILES::contains);
    }

    @Test
    public void findsThePageForAnAddress() {
        assertEquals("/", of("/"));
        assertEquals("/", of(""));
        assertEquals("/prayer.html", of("/prayer"));
        assertEquals("/ar/index.html", of("/ar/"));
        assertEquals("/ar/prayer.html", of("/ar/prayer"));
        assertEquals("/surahs/2.html", of("/surahs/2"));
    }

    @Test
    public void leavesFilesAndCapacitorAlone() {
        assertEquals("/assets/css/site.css", of("/assets/css/site.css"));
        assertEquals("/prayer.html", of("/prayer.html"));
        assertEquals("/_capacitor_file_/data/x", of("/_capacitor_file_/data/x"));
    }

    @Test
    public void saysSoWhenThereIsNoSuchPage() {
        assertEquals("/404.html", of("/nothing"));
        assertEquals("/404.html", of("/plans"));
        assertEquals("/404.html", of("/a/b/"));
    }
}
