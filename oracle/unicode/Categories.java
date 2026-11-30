import java.io.BufferedWriter;
import java.io.OutputStreamWriter;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.IntPredicate;
import java.util.function.IntUnaryOperator;

// Prints, for categories.calx, what Java's regular expressions know of each code point, in hex:
//
//     gc <first> <type>          runs of Character.getType
//     sc <first> <ordinal>       runs of Character.UnicodeScript.of
//     scname <ordinal> <name>    the UnicodeScript constants
//     scalias <alias> <ordinal>  the script aliases UnicodeScript.forName takes besides the names
//     blk <first> <index>        runs of Character.UnicodeBlock.of, -1 where it gives null
//     blkname <index> <name>     the UnicodeBlocks, by toString
//     blkkey <key> <index>       the names UnicodeBlock.forName takes, upper case
//     set <name> <first> <last>  runs of code points a Character predicate takes
//     gb <first> <type>          runs of jdk.internal.util.regex.Grapheme.getType
//     ccc <first> <class>        runs of sun.text.Normalizer.getCombiningClass, which Pattern asks
//     nfd <cp> <cp...>           java.text.Normalizer's NFD of each code point it changes, Hangul
//                                syllables aside
//     comp <first> <second> <cp> the pairs NFC composes into one code point: for each primary
//                                composite, the split of its NFD that NFC puts back together
//
// Run with --add-opens java.base/java.lang=ALL-UNNAMED, --add-opens
// java.base/jdk.internal.util.regex=ALL-UNNAMED and --add-opens java.base/sun.text=ALL-UNNAMED:
// the names forName takes, the grapheme types and the combining classes are private, so they're
// read by reflection; the rest is the JDK's public API.
public class Categories {
    static int[] cps(String s) {
        return s.codePoints().toArray();
    }

    static String str(int[] cps, int from, int to) {
        return new String(cps, from, to - from);
    }

    static String hexes(int[] cps) {
        StringBuilder sb = new StringBuilder();
        for (int c : cps) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(String.format(Locale.ROOT, "%X", c));
        }
        return sb.toString();
    }

    static void normalization() throws Exception {
        Method ccc = Class.forName("sun.text.Normalizer").getDeclaredMethod("getCombiningClass", int.class);
        ccc.setAccessible(true);
        runs("ccc", cp -> {
            try {
                return (Integer) ccc.invoke(null, cp);
            } catch (ReflectiveOperationException e) {
                throw new RuntimeException(e);
            }
        });
        for (int cp = 0; cp <= Character.MAX_CODE_POINT; cp++) {
            if (cp >= 0xAC00 && cp <= 0xD7A3) continue;
            String s = new String(Character.toChars(cp));
            String d = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD);
            if (!d.equals(s)) {
                line(String.format(Locale.ROOT, "nfd %X %s", cp, hexes(cps(d))));
            }
        }
        for (int cp = 0; cp <= Character.MAX_CODE_POINT; cp++) {
            if (cp >= 0xAC00 && cp <= 0xD7A3) continue;
            String s = new String(Character.toChars(cp));
            String d = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD);
            if (d.equals(s) || !java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFC).equals(s)) continue;
            int[] parts = cps(d);
            boolean found = false;
            for (int k = parts.length - 1; k >= 1 && !found; k--) {
                int[] a = cps(java.text.Normalizer.normalize(str(parts, 0, k), java.text.Normalizer.Form.NFC));
                int[] b = cps(java.text.Normalizer.normalize(str(parts, k, parts.length), java.text.Normalizer.Form.NFC));
                if (a.length != 1 || b.length != 1) continue;
                String pair = new String(Character.toChars(a[0])) + new String(Character.toChars(b[0]));
                if (java.text.Normalizer.normalize(pair, java.text.Normalizer.Form.NFC).equals(s)) {
                    line(String.format(Locale.ROOT, "comp %X %X %X", a[0], b[0], cp));
                    found = true;
                }
            }
            if (!found) {
                throw new IllegalStateException(String.format("no pair composes U+%X", cp));
            }
        }
    }
    static BufferedWriter out;

    static void line(String s) throws Exception {
        out.write(s);
        out.write('\n');
    }

    // Runs of equal values of f over every code point.
    static void runs(String kind, IntUnaryOperator f) throws Exception {
        int prev = Integer.MIN_VALUE;
        for (int cp = 0; cp <= Character.MAX_CODE_POINT; cp++) {
            int v = f.applyAsInt(cp);
            if (v != prev) {
                line(String.format(Locale.ROOT, "%s %X %d", kind, cp, v));
                prev = v;
            }
        }
    }

    static void set(String name, IntPredicate p) throws Exception {
        int start = -1;
        for (int cp = 0; cp <= Character.MAX_CODE_POINT + 1; cp++) {
            boolean in = cp <= Character.MAX_CODE_POINT && p.test(cp);
            if (in && start < 0) {
                start = cp;
            } else if (!in && start >= 0) {
                line(String.format(Locale.ROOT, "set %s %X %X", name, start, cp - 1));
                start = -1;
            }
        }
    }

    static IntPredicate hidden(Class<?> c, String name) throws Exception {
        Method m = c.getDeclaredMethod(name, int.class);
        m.setAccessible(true);
        return cp -> {
            try {
                return (Boolean) m.invoke(null, cp);
            } catch (ReflectiveOperationException e) {
                throw new RuntimeException(e);
            }
        };
    }

    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws Exception {
        out = new BufferedWriter(new OutputStreamWriter(System.out, StandardCharsets.UTF_8));

        runs("gc", Character::getType);

        runs("sc", cp -> Character.UnicodeScript.of(cp).ordinal());
        for (Character.UnicodeScript s : Character.UnicodeScript.values()) {
            line(String.format(Locale.ROOT, "scname %d %s", s.ordinal(), s.name()));
        }
        Field aliases = Character.UnicodeScript.class.getDeclaredField("aliases");
        aliases.setAccessible(true);
        for (Map.Entry<String, Character.UnicodeScript> e : new TreeMap<>((Map<String, Character.UnicodeScript>) aliases.get(null)).entrySet()) {
            line(String.format(Locale.ROOT, "scalias %s %d", e.getKey(), e.getValue().ordinal()));
        }

        IdentityHashMap<Character.UnicodeBlock, Integer> index = new IdentityHashMap<>();
        List<Character.UnicodeBlock> blocks = new ArrayList<>();
        for (int cp = 0; cp <= Character.MAX_CODE_POINT; cp++) {
            Character.UnicodeBlock b = Character.UnicodeBlock.of(cp);
            if (b != null && !index.containsKey(b)) {
                index.put(b, blocks.size());
                blocks.add(b);
            }
        }
        Field map = Character.UnicodeBlock.class.getDeclaredField("map");
        map.setAccessible(true);
        TreeMap<String, Character.UnicodeBlock> keys = new TreeMap<>((Map<String, Character.UnicodeBlock>) map.get(null));
        for (Character.UnicodeBlock b : keys.values()) {
            if (!index.containsKey(b)) {
                index.put(b, blocks.size());
                blocks.add(b);
            }
        }
        runs("blk", cp -> {
            Character.UnicodeBlock b = Character.UnicodeBlock.of(cp);
            return b == null ? -1 : index.get(b);
        });
        for (int i = 0; i < blocks.size(); i++) {
            line(String.format(Locale.ROOT, "blkname %d %s", i, blocks.get(i)));
        }
        for (Map.Entry<String, Character.UnicodeBlock> e : keys.entrySet()) {
            line(String.format(Locale.ROOT, "blkkey %s|%d", e.getKey(), index.get(e.getValue())));
        }

        set("alphabetic", Character::isAlphabetic);
        set("ideographic", Character::isIdeographic);
        set("lowercase", Character::isLowerCase);
        set("uppercase", Character::isUpperCase);
        set("digit", Character::isDigit);
        set("java_identifier_start", Character::isJavaIdentifierStart);
        set("java_identifier_part", Character::isJavaIdentifierPart);
        set("unicode_identifier_start", Character::isUnicodeIdentifierStart);
        set("unicode_identifier_part", Character::isUnicodeIdentifierPart);
        set("identifier_ignorable", Character::isIdentifierIgnorable);
        set("whitespace", Character::isWhitespace);
        set("mirrored", Character::isMirrored);
        set("emoji", Character::isEmoji);
        set("emoji_presentation", Character::isEmojiPresentation);
        set("emoji_modifier", Character::isEmojiModifier);
        set("emoji_modifier_base", Character::isEmojiModifierBase);
        set("emoji_component", Character::isEmojiComponent);
        set("extended_pictographic", Character::isExtendedPictographic);

        Class<?> grapheme = Class.forName("jdk.internal.util.regex.Grapheme");
        Method type = grapheme.getDeclaredMethod("getType", int.class);
        type.setAccessible(true);
        runs("gb", cp -> {
            try {
                return (Integer) type.invoke(null, cp);
            } catch (ReflectiveOperationException e) {
                throw new RuntimeException(e);
            }
        });
        Class<?> incb = Class.forName("jdk.internal.util.regex.IndicConjunctBreak");
        set("incb_linker", hidden(incb, "isLinker"));
        set("incb_consonant", hidden(incb, "isConsonant"));
        set("incb_extend", hidden(incb, "isExtend"));
        normalization();
        out.flush();
    }
}
