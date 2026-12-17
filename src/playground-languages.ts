const starterCode = `const scores = [72, 91, 66, 88, 95];
const passed = scores.filter((score) => score >= 80);

console.log('通过人数：', passed.length);
console.log({ passed, average: scores.reduce((a, b) => a + b, 0) / scores.length });

document.querySelector('#app').innerHTML = \`
  <h2>运行结果</h2>
  <p>通过分数：\${passed.join('、')}</p>
\`;`;

export const templates = {
  JavaScript: starterCode,
  Go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    // 在这里编写解题代码\n    fmt.Println("Hello, Go!")\n}',
  Java: 'public class Main {\n    public static void main(String[] args) {\n        // 在这里编写解题代码\n        System.out.println("Hello, Java!");\n    }\n}',
  Python: '# 在这里编写解题代码\nprint("Hello, Python!")',
  C: '#include <stdio.h>\n\nint main(void) {\n    // 在这里编写解题代码\n    puts("Hello, C!");\n    return 0;\n}',
  'C++': '#include <iostream>\n\nint main() {\n    // 在这里编写解题代码\n    std::cout << "Hello, C++!\\n";\n    return 0;\n}',
} as const;
export type Language = keyof typeof templates;
export const filenames: Record<Language, string> = { JavaScript: 'main.js', Go: 'main.go', Java: 'Main.java', Python: 'main.py', C: 'main.c', 'C++': 'main.cpp' };

export const languages = Object.keys(templates) as Language[];
