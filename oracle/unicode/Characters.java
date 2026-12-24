import java.util.function.IntUnaryOperator;

// Prints, for characters.calx, what `java.lang.Character` says of each code point that the regular expressions don't
// ask, in hex:
//
//     dir <first> <direction>  runs of Character.getDirectionality
//     num <first> <value>      runs of Character.getNumericValue
//
// It's all the JDK's public API.
public class Characters {
    static final StringBuilder OUT = new StringBuilder();

    static void runs(String name, IntUnaryOperator of) {
        int last = Integer.MIN_VALUE;
        for (int cp = 0; cp <= Character.MAX_CODE_POINT; cp++) {
            int value = of.applyAsInt(cp);
            if (value != last) {
                OUT.append(String.format("%s %X %d%n", name, cp, value));
                last = value;
            }
        }
    }


    public static void main(String[] args) {
        runs("dir", Character::getDirectionality);
        runs("num", Character::getNumericValue);
        System.out.print(OUT);
    }
}
