package com.dailyediting.studio;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) BgUpdater.afterUpdate(c);
        BgUpdater.schedule(c, 60 * 1000L);
    }
}
