// Лекционная задача Скляренко А.А. из чата (сообщения #39918–39920, Тема 5):
// Зубчатый двумерный динамический массив (каждая строка разной длины size[i])
// и формирование динамического массива ArrMin из минимальных элементов строк.
// Компиляция: clang++ -std=c++17 -Wall -Wextra lecture_jagged_array.cpp -o jagged

#include <iostream>

// Поиск минимума в одномерном динамическом массиве длины len
int findRowMin(const int* row, int len) {
    int minVal = row[0];
    for (int j = 1; j < len; ++j) {
        if (row[j] < minVal) {
            minVal = row[j];
        }
    }
    return minVal;
}

int main() {
    const int n = 3; // количество строк
    int lengths[n] = {4, 2, 5}; // разная длина каждой строки (зубчатый массив)

    // 1. Выделяем массив длин и сам зубчатый массив указателей
    int* size = new int[n];
    int** matrix = new int*[n];

    int demoValues[3][5] = {
        {12, -5, 8, 3, 0},
        {7, 4, 0, 0, 0},
        {19, 2, 0, -11, 6}
    };

    for (int i = 0; i < n; ++i) {
        size[i] = lengths[i];
        matrix[i] = new int[size[i]];
        for (int j = 0; j < size[i]; ++j) {
            matrix[i][j] = demoValues[i][j];
        }
    }

    // 2. Формируем массив ArrMin из минимальных элементов каждой строки
    int* ArrMin = new int[n];
    std::cout << "Зубчатый двумерный массив:\n";
    for (int i = 0; i < n; ++i) {
        std::cout << "  Строка " << i << " (длина " << size[i] << "): ";
        for (int j = 0; j < size[i]; ++j) {
            std::cout << matrix[i][j] << " ";
        }
        ArrMin[i] = findRowMin(matrix[i], size[i]);
        std::cout << " -> min = " << ArrMin[i] << "\n";
    }

    std::cout << "Массив минимумов ArrMin: ";
    for (int i = 0; i < n; ++i) {
        std::cout << ArrMin[i] << " ";
    }
    std::cout << "\n";

    // 3. Строго обратный порядок освобождения динамической памяти (без утечек!)
    for (int i = 0; i < n; ++i) {
        delete[] matrix[i];
    }
    delete[] matrix;
    delete[] size;
    delete[] ArrMin;

    return 0;
}
