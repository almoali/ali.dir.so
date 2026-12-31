package so.dir.ali.app;

import java.util.function.Predicate;

/** The addresses of the website do not end in ".html". This finds the file in the app for an address. */
final class PagePath {

    private PagePath() {}

    static String of(String path, Predicate<String> exists) {
        if (path == null || path.isEmpty() || path.equals("/")) return "/";
        // Files such as /assets/css/site.css, and addresses of Capacitor itself, stay as they are.
        if (path.startsWith("/_capacitor_") || path.substring(path.lastIndexOf('/') + 1).contains(".")) return path;
        String page = path.endsWith("/") ? path + "index.html" : path + ".html";
        return exists.test(page) ? page : "/404.html";
    }
}
