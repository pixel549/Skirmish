package dev.jake.skirmish;

/** What a match's "turn" entry changing means for this player. No Android in here, so it can be tested on a computer. */
final class Turns {
    private Turns() { }

    /** The alert to show, or null. was: what this phone last knew ("" if nothing). now: join, kits, hero, foe or over. */
    static String news(String side, String was, String now, String name) {
        if (now == null || now.equals(was)) return null;
        String who = name == null || name.isEmpty() ? "Your mate" : name;
        if (now.equals(side)) return "kits".equals(was) || "join".equals(was) ? who + " is ready. You go first." : who + " has had their turn. You're up.";
        if (now.equals("kits") && "join".equals(was)) return "Someone has joined your match. Pick your kits.";
        if (now.equals("over") && !was.isEmpty()) return "Your match with " + (name == null || name.isEmpty() ? "your mate" : name) + " is over. See how it ended.";
        return null;
    }

    /** Minutes until the next look: soon after leaving the app, then further apart, until the regular 15-minute check takes over (0). */
    static int next(int wait) { return wait * 2 < 15 ? wait * 2 : 0; }
}
