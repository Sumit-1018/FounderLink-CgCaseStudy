import java.util.Scanner;

public class javaPracticeQuestion {
    public static int[] findMinMax(int[] numbers) {

        int min = numbers[0];
        int max = numbers[0];

        for (int number : numbers) {
            if (number < min) {
                min = number;
            }
            if (number > max) {
                max = number;
            }
        }

        return new int[] { min, max };
    }
    public static void main(String[] args) {
        int[] numbers = { 12, 5, 89, 3, 44, 27, 91, 8 };

        int[] result = findMinMax(numbers);

        System.out.println("Minimum value: " + result[0]);
        System.out.println("Maximum value: " + result[1]);

    }

    
}
