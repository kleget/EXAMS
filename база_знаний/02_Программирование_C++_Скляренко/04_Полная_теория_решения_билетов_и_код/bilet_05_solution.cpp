// Полное эталонное решение практических задач Билета №5 (Скляренко А.А.)
// Задачи 3, 4 и 5 объединены в один компилируемый файл с подробными комментариями.
// Компиляция: clang++ -std=c++17 -Wall -Wextra bilet_05_solution.cpp -o bilet_05

#include <iostream>
#include <cmath>
#include <stdexcept>

// ============================================================================
// ЗАДАЧА 3 (Билет №5)
// Разработать класс «Угол» (градусы и минуты) и класс «Треугольник» (содержит
// три угла и длины сторон — КОМПОЗИЦИЯ). Реализовать дружественную операцию
// вывода в поток (operator<<) полной информации об объектах этих классов.
// ============================================================================

class Angle {
private:
    int degrees; // градусы
    int minutes; // минуты (0..59)

    void normalize() {
        int totalMinutes = degrees * 60 + minutes;
        degrees = totalMinutes / 60;
        minutes = totalMinutes % 60;
        if (minutes < 0) {
            minutes += 60;
            degrees -= 1;
        }
    }

public:
    Angle(int deg = 60, int min = 0) : degrees(deg), minutes(min) {
        normalize();
    }

    int getDegrees() const { return degrees; }
    int getMinutes() const { return minutes; }

    // Для Задачи 5: чтобы шаблонная функция sum(a, b) сработала для (int + Angle)
    // БЕЗ специализации шаблона, достаточно перегрузить дружественный operator+!
    friend Angle operator+(int addDegrees, const Angle& a) {
        return Angle(a.degrees + addDegrees, a.minutes);
    }

    friend Angle operator+(const Angle& a, const Angle& b) {
        return Angle(a.degrees + b.degrees, a.minutes + b.minutes);
    }

    // Дружественная операция вывода в поток для класса «Угол»
    friend std::ostream& operator<<(std::ostream& os, const Angle& a) {
        os << a.degrees << "° " << a.minutes << "'";
        return os;
    }
};

class Triangle {
private:
    // КОМПОЗИЦИЯ (закрашенный ромб в UML): объекты Angle живут внутри Triangle
    Angle angleA;
    Angle angleB;
    Angle angleC;
    double sideA;
    double sideB;
    double sideC;

public:
    Triangle(const Angle& A, const Angle& B, const Angle& C,
             double a, double b, double c)
        : angleA(A), angleB(B), angleC(C), sideA(a), sideB(b), sideC(c) {}

    // Дружественная операция вывода полной информации о треугольнике
    friend std::ostream& operator<<(std::ostream& os, const Triangle& t) {
        os << "Треугольник:\n"
           << "  Стороны: a = " << t.sideA
           << ", b = " << t.sideB
           << ", c = " << t.sideC << "\n"
           << "  Углы:    A = " << t.angleA
           << ", B = " << t.angleB
           << ", C = " << t.angleC;
        return os;
    }
};

// ============================================================================
// ЗАДАЧА 4 (Билет №5)
// Разработать класс «Комплексное число» так, чтобы НЕ БЫЛО возможности создать
// больше ТРЁХ экземпляров этого класса. Продемонстрировать в main.
// (Паттерн: закрытый конструктор + статический счётчик + статический метод-фабрика)
// ============================================================================

class Complex {
private:
    double re;
    double im;
    static int instanceCount;          // текущее количество живых объектов
    static const int MAX_INSTANCES = 3; // лимит экземпляров

    // Конструктор и конструктор копирования ЗАКРЫТЫ (private),
    // чтобы никто не мог создать объект в обход проверки лимита!
    Complex(double r = 0.0, double i = 0.0) : re(r), im(i) {
        ++instanceCount;
    }

    Complex(const Complex&) = delete;
    Complex& operator=(const Complex&) = delete;

public:
    ~Complex() {
        --instanceCount;
    }

    // Статический фабричный метод — единственный способ создать объект
    static Complex* create(double r = 0.0, double i = 0.0) {
        if (instanceCount >= MAX_INSTANCES) {
            std::cout << "[Отказ] Нельзя создать больше " << MAX_INSTANCES
                      << " объектов Complex! Сейчас активных: " << instanceCount << "\n";
            return nullptr;
        }
        return new Complex(r, i);
    }

    static int getCount() {
        return instanceCount;
    }

    friend std::ostream& operator<<(std::ostream& os, const Complex& c) {
        os << c.re << (c.im >= 0 ? " + " : " - ") << std::abs(c.im) << "i";
        return os;
    }
};

// Обязательная инициализация статического поля ВНЕ класса!
int Complex::instanceCount = 0;

// ============================================================================
// ЗАДАЧА 5 (Билет №5)
// Разработать шаблонную функцию для суммирования элементов (могут быть разного
// типа). Применить для: (1) двух int, (2) двух float, (3) int и «Угол» из п.3,
// НЕ ИСПОЛЬЗУЯ специализацию шаблона!
// ============================================================================

template <typename T1, typename T2>
auto sumElements(const T1& first, const T2& second) {
    // Работает без специализации шаблона, так как для int + Angle
    // в классе Angle перегружен дружественный operator+(int, const Angle&)!
    return first + second;
}

int main() {
    std::cout << "=== БИЛЕТ №5: ЗАДАЧА 3 (Угол и Треугольник) ===\n";
    Angle a1(59, 30), a2(60, 30), a3(60, 0);
    Triangle tri(a1, a2, a3, 5.0, 5.0, 5.0);
    std::cout << tri << "\n\n";

    std::cout << "=== БИЛЕТ №5: ЗАДАЧА 4 (Complex: максимум 3 объекта) ===\n";
    Complex* c1 = Complex::create(1.0, 2.0);
    Complex* c2 = Complex::create(3.0, -4.0);
    Complex* c3 = Complex::create(0.5, 0.5);
    Complex* c4 = Complex::create(9.0, 9.0); // 4-й объект НЕ создастся (вернёт nullptr)

    if (c1) std::cout << "c1 = " << *c1 << "\n";
    if (c2) std::cout << "c2 = " << *c2 << "\n";
    if (c3) std::cout << "c3 = " << *c3 << "\n";
    if (!c4) std::cout << "c4 == nullptr (ограничение сработало!)\n";

    // Если удалить один объект, слот освободится:
    delete c3;
    std::cout << "После delete c3 активных объектов: " << Complex::getCount() << "\n";
    c4 = Complex::create(9.0, 9.0);
    if (c4) std::cout << "Теперь c4 успешно создан: " << *c4 << "\n\n";

    delete c1;
    delete c2;
    delete c4;

    std::cout << "=== БИЛЕТ №5: ЗАДАЧА 5 (Шаблон суммы БЕЗ специализации) ===\n";
    std::cout << "int + int:     " << sumElements(10, 25) << "\n";
    std::cout << "float + float: " << sumElements(2.5f, 3.75f) << "\n";
    std::cout << "int + Angle:   " << sumElements(15, a1) << "\n";

    return 0;
}
