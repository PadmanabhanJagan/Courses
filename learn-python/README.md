# Learn Python

An interactive Python course that runs real Python in the browser. Each lesson moves through short steps beside a live diagram of the program, the variables and objects in memory (with arrows showing which names point at which lists and objects), and the printed output. You can step through any program line by line, edit and run it, and check your answers in the "Your turn" exercises.

## What's covered

40 lessons in 10 chapters:

1. **Getting Started**: how a program runs, print, variables, numbers, strings, input and type conversion, reading error messages
2. **Making Decisions**: booleans and comparisons, if/elif/else, and/or/not, truthiness
3. **Loops**: while, for and range, break and continue, nested loops
4. **Collections**: lists, shared references and copies, tuples, dictionaries, sets
5. **Functions**: def and return, parameters and defaults, scope, recursion
6. **Text & Data**: string methods, f-strings, comprehensions, enumerate and zip, sorting with key and lambda
7. **Errors & Exceptions**: try/except/else/finally, raising errors, custom exceptions
8. **Objects & Classes**: classes and objects, methods, inheritance and super(), special methods
9. **Modules, Files & Generators**: importing, reading and writing files, generators and yield
10. **Advanced Functions**: *args and **kwargs, closures, decorators, a small project

## Features

- A night-time level map of every lesson, grouped into worlds, with XP, levels, badges and a daily streak (all saved in your browser)

- Real Python 3 (Pyodide) running in the page, with no server
- Step through every program: first/back/play/next/last, with the line that runs next and the line that just ran marked
- Memory diagram: one frame per function call, variables that change highlighted, and lists, dictionaries, objects, classes and functions drawn as boxes with arrows
- Output console, an Input box for programs that call input(), and plain-English explanations of errors
- Exercises checked by comparing output (for several sets of inputs) or by running tests
- Pannable, zoomable diagram, lesson list with progress saved in your browser, search (Ctrl+K), and links to any step (for example `#l15-s1`)

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page layout and styles |
| `harness.js` | The Python code that runs a program line by line and records each step |
| `runner.js` | Loads Pyodide and calls the harness |
| `lessons.js` | All lesson content and exercises |
| `game.js` | The level map, XP, levels, badges, streaks and celebrations (shared by both courses) |
| `app.js` | The page logic: diagram, stepping, editor, checks, search, progress |

## Run it locally

Serve the folder with any static web server (for example `python -m http.server`) and open it. Python is downloaded from the jsDelivr CDN on first load, about 10 MB, then cached by the browser.

## Add a lesson

Add an entry to `LESSONS` in `lessons.js`. Each step has a title (`t`), a tag (`k`: concept, query, change or try), body HTML (`b`), and either a program to show (`code`, plus optional `inputs`) or an exercise (`goal`, `start`, `sol`, `hint`). Exercises are checked by comparing printed output with the answer's for each input list in `cases`, or by running `tests` (Python assert statements) after the learner's code.
