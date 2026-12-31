package so.dir.ali.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.UserManager;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationRestoreReceiver;
import com.capacitorjs.plugins.localnotifications.LocalNotificationSchedule;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import java.util.ArrayList;
import java.util.Date;
import java.util.Set;

/**
 * Sets the alerts again after a restart, an update, another time zone, a changed clock or a changed permission. Android
 * forgets them then. The receiver of the notifications package would show every alert that was missed in the meantime
 * at once, so "It is time for Fajr" could come in the afternoon. Alerts whose time has passed are taken out first.
 */
public class AlertsAgain extends BroadcastReceiver {

    private static final Set<String> AFTER = Set.of(
        Intent.ACTION_BOOT_COMPLETED,
        "android.intent.action.QUICKBOOT_POWERON",
        Intent.ACTION_MY_PACKAGE_REPLACED,
        Intent.ACTION_TIMEZONE_CHANGED,
        Intent.ACTION_TIME_CHANGED,
        "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"
    );

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent.getAction() == null || !AFTER.contains(intent.getAction())) return;
        UserManager user = context.getSystemService(UserManager.class);
        if (user == null || !user.isUserUnlocked()) return;
        NotificationStorage kept = new NotificationStorage(context);
        Date now = new Date();
        for (String id : new ArrayList<>(kept.getSavedNotificationIds())) {
            LocalNotification alert = kept.getSavedNotification(id);
            LocalNotificationSchedule when = alert == null ? null : alert.getSchedule();
            if (when != null && !when.isPerpetual() && when.getAt() != null && when.getAt().before(now)) kept.deleteNotification(id);
        }
        new LocalNotificationRestoreReceiver().onReceive(context, intent);
    }
}
