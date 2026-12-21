// Полное эталонное решение практических задач Билета №9 (Скляренко А.А.)
// Задачи 3, 4 и 5 объединены в один компилируемый файл с подробными комментариями.
// Компиляция: clang++ -std=c++17 -Wall -Wextra bilet_09_solution.cpp -o bilet_09

#include <iostream>
#include <string>

// ============================================================================
// ЗАДАЧА 3 (Билет №9)
// Иерархия наследования: «Периферийные устройства» (абстрактный класс) ->
// «Принтер» -> «Лазерный» (и «Струйный» для демонстрации полиморфизма).
// Не менее двух полей и виртуальных методов, показать полиморфный вызов.
// ============================================================================

class PeripheralDevice {
protected:
    std::string brand;
    std::string connectionType; // USB, Wi-Fi, Ethernet

public:
    PeripheralDevice(const std::string& b, const std::string& conn)
        : brand(b), connectionType(conn) {}

    // ОБЯЗАТЕЛЬНО виртуальный деструктор в базовом полиморфном классе!
    virtual ~PeripheralDevice() = default;

    // Чисто виртуальные функции (= 0) делают класс АБСТРАКТНЫМ
    virtual void printInfo() const = 0;
    virtual std::string getDeviceRole() const = 0;

    const std::string& getBrand() const { return brand; }
    const std::string& getConnectionType() const { return connectionType; }
};

class Printer : public PeripheralDevice {
protected:
    int pagesPerMinute;
    bool duplexSupport;

public:
    Printer(const std::string& b, const std::string& conn, int ppm, bool duplex)
        : PeripheralDevice(b, conn), pagesPerMinute(ppm), duplexSupport(duplex) {}

    void printInfo() const override {
        std::cout << "[Принтер] Бренд: " << brand
                  << ", Интерфейс: " << connectionType
                  << ", Скорость: " << pagesPerMinute << " стр/мин"
                  << ", Двусторонняя печать: " << (duplexSupport ? "Да" : "Нет") << "\n";
    }

    std::string getDeviceRole() const override {
        return "Печать документов";
    }

    int getPagesPerMinute() const { return pagesPerMinute; }
    bool hasDuplex() const { return duplexSupport; }
};

class LaserPrinter : public Printer {
private:
    int tonerResourcePages;
    int dpiResolution;

public:
    LaserPrinter(const std::string& b, const std::string& conn, int ppm,
                 bool duplex, int tonerPages, int dpi)
        : Printer(b, conn, ppm, duplex),
          tonerResourcePages(tonerPages),
          dpiResolution(dpi) {}

    void printInfo() const override {
        std::cout << "[Лазерный принтер] Бренд: " << brand
                  << ", Интерфейс: " << connectionType
                  << ", Скорость: " << pagesPerMinute << " стр/мин"
                  << ", Ресурс тонера: " << tonerResourcePages << " стр."
                  << ", Разрешение: " << dpiResolution << " dpi\n";
    }

    std::string getDeviceRole() const override {
        return "Высокоскоростная лазерная печать";
    }
};

// ============================================================================
// ЗАДАЧА 4 (Билет №9)
// Класс «Множество» (без дубликатов): конструктор по умолчанию, с параметрами,
// конструктор копирования, operator= (Правило трёх!), операция сложения (объединение
// множеств), вывод в поток (operator<<) и подсчёт активных объектов в памяти (static).
// ============================================================================

class IntSet {
private:
    int* data;
    int size;
    static int activeObjects; // счётчик живых объектов в памяти

    bool contains(int value) const {
        for (int i = 0; i < size; ++i) {
            if (data[i] == value) return true;
        }
        return false;
    }

public:
    // 1. Конструктор по умолчанию
    IntSet() : data(nullptr), size(0) {
        ++activeObjects;
    }

    // 2. Конструктор с параметрами (из массива, автоматически убирает дубликаты)
    IntSet(const int* arr, int n) : data(nullptr), size(0) {
        ++activeObjects;
        if (arr && n > 0) {
            int* temp = new int[n];
            int uniqueCount = 0;
            for (int i = 0; i < n; ++i) {
                bool dup = false;
                for (int j = 0; j < uniqueCount; ++j) {
                    if (temp[j] == arr[i]) {
                        dup = true;
                        break;
                    }
                }
                if (!dup) {
                    temp[uniqueCount++] = arr[i];
                }
            }
            size = uniqueCount;
            data = new int[size];
            for (int i = 0; i < size; ++i) {
                data[i] = temp[i];
            }
            delete[] temp;
        }
    }

    // 3. Конструктор копирования (глубокое копирование!)
    IntSet(const IntSet& other) : data(nullptr), size(other.size) {
        ++activeObjects;
        if (size > 0) {
            data = new int[size];
            for (int i = 0; i < size; ++i) {
                data[i] = other.data[i];
            }
        }
    }

    // 4. Оператор присваивания (с защитой от самоприсваивания)
    IntSet& operator=(const IntSet& other) {
        if (this == &other) return *this;
        delete[] data;
        size = other.size;
        data = (size > 0) ? new int[size] : nullptr;
        for (int i = 0; i < size; ++i) {
            data[i] = other.data[i];
        }
        return *this;
    }

    // 5. Деструктор
    ~IntSet() {
        delete[] data;
        --activeObjects;
    }

    // Операция сложения двух множеств (объединение без дубликатов)
    IntSet operator+(const IntSet& other) const {
        int* combined = new int[size + other.size];
        int total = 0;
        for (int i = 0; i < size; ++i) combined[total++] = data[i];
        for (int i = 0; i < other.size; ++i) combined[total++] = other.data[i];
        IntSet result(combined, total);
        delete[] combined;
        return result;
    }

    static int getActiveCount() {
        return activeObjects;
    }

    friend std::ostream& operator<<(std::ostream& os, const IntSet& s) {
        os << "{ ";
        for (int i = 0; i < s.size; ++i) {
            os << s.data[i] << (i + 1 < s.size ? ", " : " ");
        }
        os << "}";
        return os;
    }
};

int IntSet::activeObjects = 0;

// ============================================================================
// ЗАДАЧА 5 (Билет №9)
// Шаблонная функция проверки на равенство двух элементов.
// Проверить для: (1) двух int, (2) двух char (в билете опечатка «chat»!),
// (3) двух объектов «Принтер» из п.3, ИСПОЛЬЗУЯ явную специализацию шаблона!
// ============================================================================

// Общий шаблон функции
template <typename T>
bool areEqual(const T& a, const T& b) {
    return a == b;
}

// Явная специализация шаблона (template <>) для класса Printer
template <>
bool areEqual<Printer>(const Printer& a, const Printer& b) {
    return a.getBrand() == b.getBrand() &&
           a.getConnectionType() == b.getConnectionType() &&
           a.getPagesPerMinute() == b.getPagesPerMinute() &&
           a.hasDuplex() == b.hasDuplex();
}

int main() {
    std::cout << "=== БИЛЕТ №9: ЗАДАЧА 3 (Полиморфная иерархия устройств) ===\n";
    // Демонстрация динамического полиморфизма через массив указателей на базовый класс
    PeripheralDevice* devices[2];
    devices[0] = new Printer("HP", "USB", 22, false);
    devices[1] = new LaserPrinter("Kyocera", "Ethernet", 40, true, 12000, 1200);

    for (int i = 0; i < 2; ++i) {
        devices[i]->printInfo(); // позднее связывание через vtable/vptr!
        std::cout << "  Назначение: " << devices[i]->getDeviceRole() << "\n";
        delete devices[i]; // корректно вызовет деструкторы благодаря virtual ~PeripheralDevice()
    }
    std::cout << "\n";

    std::cout << "=== БИЛЕТ №9: ЗАДАЧА 4 (Класс «Множество» + static счётчик) ===\n";
    int a[] = {1, 2, 3, 2, 4};
    int b[] = {3, 4, 5, 6};
    {
        IntSet s1(a, 5);
        IntSet s2(b, 4);
        IntSet s3 = s1 + s2; // объединение
        std::cout << "s1 = " << s1 << "\n";
        std::cout << "s2 = " << s2 << "\n";
        std::cout << "s1 + s2 = " << s3 << "\n";
        std::cout << "Активных множеств в блоке: " << IntSet::getActiveCount() << "\n";
    }
    std::cout << "Активных множеств после выхода из блока: " << IntSet::getActiveCount() << "\n\n";

    std::cout << "=== БИЛЕТ №9: ЗАДАЧА 5 (Шаблон areEqual + специализация для Printer) ===\n";
    std::cout << std::boolalpha;
    std::cout << "areEqual(42, 42):     " << areEqual(42, 42) << "\n";
    std::cout << "areEqual('A', 'Z'):   " << areEqual('A', 'Z') << "\n";

    Printer p1("Canon", "Wi-Fi", 30, true);
    Printer p2("Canon", "Wi-Fi", 30, true);
    Printer p3("Brother", "USB", 20, false);
    std::cout << "areEqual(p1, p2):     " << areEqual(p1, p2) << "\n";
    std::cout << "areEqual(p1, p3):     " << areEqual(p1, p3) << "\n";

    return 0;
}
