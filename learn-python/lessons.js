/* Learn Python: lessons. Each step shows a program (code) or sets an exercise (goal).
   Exercises are checked by comparing printed output with the answer's (for every set of
   inputs in cases), or by running the tests. */
(function (root) {
  const c = String.raw;
  const CHAPTERS = ['Getting Started', 'Making Decisions', 'Loops', 'Collections', 'Functions', 'Text & Data', 'Errors & Exceptions', 'Objects & Classes', 'Modules, Files & Generators', 'Advanced Functions'];
  const L = (ch, t, steps) => ({ c: ch, t, steps });
  const LESSONS = [
    /* ===== 1. Getting Started ===== */
    L(0, 'How Python runs a program', [
      { t: 'One line at a time', k: 'concept', code: c`print("Hello!")
print("Python runs your lines")
print("from top to bottom.")`, b: `<p>A program is a list of instructions. Python runs them one at a time, from the first line down.</p><p>Use the step buttons under the diagram (◀ ▶) to walk through it. The orange arrow marks the line that runs next, and the output fills in as each <code>print</code> runs.</p>` },
      { t: 'Printing several things', k: 'query', code: c`print("Total:", 3 + 4)
print("a", "b", "c", sep="-")
print("No new line here", end="")
print("!")`, b: `<p><code>print</code> can take several values: it puts a space between them. <code>sep</code> changes that separator, and <code>end</code> changes what goes at the end (normally a new line).</p><p>Python works out <code>3 + 4</code> before printing it.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print exactly two lines: <b>Hello, Python!</b> and then <b>I am learning.</b>', start: c`print()`, sol: c`print("Hello, Python!")
print("I am learning.")`, hint: 'Two print lines, each with text in quotes.' }
    ]),
    L(0, 'Variables', [
      { t: 'A name for a value', k: 'concept', code: c`city = "Chennai"
year = 2026
print(city)
print(year)`, b: `<p><code>=</code> stores a value under a name: a <b>variable</b>. Watch the <b>Memory</b> panel: each name appears as the line that creates it runs.</p><p>Text goes in quotes; numbers don't.</p>` },
      { t: 'Changing a value', k: 'query', code: c`score = 10
score = score + 5
print(score)`, b: `<p>A variable can be given a new value at any time. On line 2, Python first works out <code>score + 5</code> using the old value (10), then stores the answer back in <code>score</code>.</p><p>So <code>=</code> means "store", not "is equal to".</p>` },
      { t: 'Swapping two values', k: 'query', code: c`a = 1
b = 2
a, b = b, a
print(a, b)`, b: `<p>Python can assign several names at once. The right side is worked out first, then both names are updated together, so this swaps them without a spare variable.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Store <b>"Asha"</b> in a variable called <b>name</b> and <b>30</b> in <b>age</b>, then print <b>Asha is 30</b> using the variables.', start: c`name =
age =
print()`, sol: c`name = "Asha"
age = 30
print(name, "is", age)`, tests: c`assert name == "Asha", "name should hold 'Asha'"
assert age == 30, "age should hold 30"`, hint: 'print(name, "is", age) puts spaces between the parts.' }
    ]),
    L(0, 'Numbers & arithmetic', [
      { t: 'The maths operators', k: 'concept', code: c`print(7 + 2, 7 - 2, 7 * 2)
print(7 / 2)
print(7 // 2, 7 % 2)
print(2 ** 10)`, b: `<p><code>/</code> always gives a decimal (a <b>float</b>). <code>//</code> divides and drops the remainder, <code>%</code> gives just the remainder, and <code>**</code> is "to the power of".</p>` },
      { t: 'Whole numbers and decimals', k: 'query', code: c`x = 3
y = 3.0
print(type(x), type(y))
print(0.1 + 0.2)
print(round(0.1 + 0.2, 2))`, b: `<p>Python has <code>int</code> for whole numbers and <code>float</code> for decimals. Floats are stored in binary, so some decimals come out very slightly off. <code>round(x, 2)</code> tidies them for display.</p>` },
      { t: 'Shortcuts like +=', k: 'query', code: c`total = 0
total += 5
total *= 3
total -= 1
print(total)`, b: `<p><code>total += 5</code> is short for <code>total = total + 5</code>. The same works for <code>-=</code>, <code>*=</code> and <code>/=</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'A film lasts <b>135</b> minutes. Print it as hours and minutes: <b>2 h 15 min</b>.', start: c`minutes = 135
`, sol: c`minutes = 135
print(minutes // 60, "h", minutes % 60, "min")`, hint: 'minutes // 60 gives the hours, minutes % 60 the minutes left over.' }
    ]),
    L(0, 'Strings', [
      { t: 'Joining text', k: 'concept', code: c`greeting = "Hello"
name = 'Asha'
message = greeting + ", " + name + "!"
print(message)
print(len(message))`, b: `<p>Text is called a <b>string</b>. Single or double quotes both work. <code>+</code> joins strings, and <code>len()</code> counts the characters.</p>` },
      { t: 'Indexing and slicing', k: 'query', code: c`word = "Python"
print(word[0], word[-1])
print(word[0:3])
print(word[2:])`, b: `<p>Each character has a position, counting from <b>0</b>. Negative positions count from the end, so <code>-1</code> is the last character.</p><p><code>word[0:3]</code> is a <b>slice</b>: from position 0 up to, but not including, 3.</p>` },
      { t: 'Strings never change', k: 'query', code: c`word = "python"
loud = word.upper()
print(word, loud)`, b: `<p><code>.upper()</code> doesn't change <code>word</code>. It makes a new string. Strings are <b>immutable</b>: to "change" one, you make a new one and store that.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print the <b>first 3</b> letters of <code>word</code>, then the <b>last 3</b>, on separate lines.', start: c`word = "programming"
`, sol: c`word = "programming"
print(word[:3])
print(word[-3:])`, hint: 'word[:3] and word[-3:]' }
    ]),
    L(0, 'Input & type conversion', [
      { t: 'Asking the user', k: 'concept', code: c`name = input("What's your name? ")
print("Hi,", name)`, inputs: ['Asha'], b: `<p><code>input()</code> shows a prompt and waits for the user to type a line. Here, the typing comes from the <b>Input</b> box under the editor: one line per <code>input()</code> call. Change it and press Run.</p>` },
      { t: 'input() always gives text', k: 'change', code: c`age = input("Age? ")
print(age + 1)`, inputs: ['20'], b: `<p>This fails on purpose. Even when someone types 20, <code>input()</code> returns the <i>text</i> "20", and Python won't add text and a number together.</p>` },
      { t: 'Convert with int() and str()', k: 'query', code: c`age = int(input("Age? "))
print("Next year you'll be", age + 1)
print("You typed " + str(age))`, inputs: ['20'], b: `<p><code>int()</code> turns text into a whole number and <code>float()</code> into a decimal. <code>str()</code> goes the other way, which is needed to join a number onto text with <code>+</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Read <b>two numbers</b> with <code>input()</code> and print their <b>sum</b>.', start: c`a = input()
b = input()
`, sol: c`a = int(input())
b = int(input())
print(a + b)`, inputs: ['3', '4'], cases: [['3', '4'], ['10', '-2'], ['0', '0']], hint: 'Wrap each input() in int() before adding.' }
    ]),
    L(0, 'Reading error messages', [
      { t: 'An error is a clue', k: 'change', code: c`price = 40
print(prise)`, b: `<p>When Python can't run a line, it stops and reports an <b>error</b>: its type, the line, and a message. <code>NameError</code> means a name it has never seen, usually a typo.</p><p>The panel on the right adds a plain-English hint.</p>` },
      { t: 'Syntax errors', k: 'change', code: c`print("Hello"
print("World")`, b: `<p>A <code>SyntaxError</code> means Python can't even read the program, so nothing runs. A missing bracket, quote or colon is the usual cause. The reported line can be the one <i>after</i> the real mistake.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Fix the program so it prints <b>Total: 5</b>.', start: c`total = 5
print("Total: " + total)`, sol: c`total = 5
print("Total: " + str(total))`, hint: 'Text and a number can\'t be joined with +. Use str(total).' }
    ]),

    /* ===== 2. Making Decisions ===== */
    L(1, 'True, False & comparisons', [
      { t: 'Questions with yes/no answers', k: 'concept', code: c`print(5 > 3, 5 == 3, 5 != 3)
age = 17
is_adult = age >= 18
print(is_adult)`, b: `<p>Comparisons give a <b>boolean</b>: <code>True</code> or <code>False</code>. <code>==</code> asks "equal?" and <code>!=</code> asks "not equal?". Don't mix up <code>==</code> (compare) with <code>=</code> (store).</p>` },
      { t: 'Is it in there?', k: 'query', code: c`print("a" in "cat")
print("z" in "cat")
print(3 in [1, 2, 3])`, b: `<p><code>in</code> checks whether something appears inside a string or a list.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Read a number and print <b>True</b> if it\'s even, otherwise <b>False</b>.', start: c`n = int(input())
`, sol: c`n = int(input())
print(n % 2 == 0)`, inputs: ['42'], cases: [['42'], ['7'], ['0']], hint: 'An even number has remainder 0 when divided by 2: n % 2 == 0' }
    ]),
    L(1, 'if, elif & else', [
      { t: 'Run code only sometimes', k: 'concept', code: c`temp = 31
if temp > 30:
    print("It's hot!")
    print("Drink water.")
print("Done")`, b: `<p><code>if</code> runs the indented lines below it only when the condition is True. Step through and watch the arrow: change 31 to 20 and run again to see those lines skipped.</p><p>The colon and the 4-space <b>indent</b> mark which lines belong to the <code>if</code>.</p>` },
      { t: 'Several choices', k: 'query', code: c`score = 72
if score >= 90:
    grade = "A"
elif score >= 70:
    grade = "B"
elif score >= 50:
    grade = "C"
else:
    grade = "F"
print(grade)`, b: `<p>Python checks each condition from the top and runs the first one that's True, then skips the rest. <code>else</code> catches everything left over.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Read a number and print <b>positive</b>, <b>negative</b> or <b>zero</b>.', start: c`n = int(input())
`, sol: c`n = int(input())
if n > 0:
    print("positive")
elif n < 0:
    print("negative")
else:
    print("zero")`, inputs: ['-5'], cases: [['-5'], ['3'], ['0']], hint: 'if n > 0 … elif n < 0 … else …' }
    ]),
    L(1, 'and, or & not', [
      { t: 'Combine conditions', k: 'concept', code: c`age = 25
has_ticket = True
if age >= 18 and has_ticket:
    print("Come in!")
if age < 12 or age > 65:
    print("Discount")
print(not has_ticket)`, b: `<p><code>and</code> needs both sides True. <code>or</code> needs at least one. <code>not</code> flips True and False.</p>` },
      { t: 'Truthy and falsy', k: 'query', code: c`for value in [0, 7, "", "hi", [], [1]]:
    if value:
        print(repr(value), "is truthy")
    else:
        print(repr(value), "is falsy")`, b: `<p>Any value can be used as a condition. Zero, empty text and empty lists count as False; everything else counts as True. So <code>if name:</code> means "if name isn't empty".</p>` },
      { t: 'Your turn', k: 'try', goal: 'Read a year and print <b>True</b> if it\'s a leap year: divisible by 4, but not by 100 unless also by 400.', start: c`year = int(input())
`, sol: c`year = int(input())
print(year % 4 == 0 and (year % 100 != 0 or year % 400 == 0))`, inputs: ['2024'], cases: [['2024'], ['1900'], ['2000'], ['2023']], hint: 'year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)' }
    ]),

    /* ===== 3. Loops ===== */
    L(2, 'while loops', [
      { t: 'Repeat while true', k: 'concept', code: c`count = 1
while count <= 3:
    print("Count:", count)
    count += 1
print("Finished")`, b: `<p><code>while</code> repeats its indented block as long as the condition is True. Step through and watch the arrow jump back up to line 2 after each round.</p>` },
      { t: 'A loop that never ends', k: 'change', code: c`n = 1
while n > 0:
    n += 1`, b: `<p><code>n</code> only grows, so <code>n &gt; 0</code> never becomes False: an <b>infinite loop</b>. Here it's stopped after a limit. In a real program it would run forever, so make sure something in the loop moves toward stopping.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Use a <code>while</code> loop to print <b>5, 4, 3, 2, 1</b> (one per line), then <b>Liftoff!</b>', start: c`n = 5
`, sol: c`n = 5
while n > 0:
    print(n)
    n -= 1
print("Liftoff!")`, hint: 'while n > 0: print(n), then n -= 1' }
    ]),
    L(2, 'for loops & range', [
      { t: 'Go through every item', k: 'concept', code: c`for fruit in ["apple", "banana", "cherry"]:
    print("I like", fruit)`, b: `<p>A <code>for</code> loop takes each item in turn and runs the block with the loop variable set to it. Watch <code>fruit</code> change in Memory.</p>` },
      { t: 'Counting with range()', k: 'query', code: c`for i in range(5):
    print(i, end=" ")
print()
for i in range(2, 11, 2):
    print(i, end=" ")`, b: `<p><code>range(5)</code> gives 0 to 4: it stops <i>before</i> 5. <code>range(start, stop, step)</code> picks the start and the jump.</p>` },
      { t: 'Adding up in a loop', k: 'query', code: c`total = 0
for n in range(1, 6):
    total += n
print(total)`, b: `<p>A common pattern: start a variable at 0, then add to it on every pass. This adds 1 + 2 + 3 + 4 + 5.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print the 7 times table from 1 to 5, like <b>7 x 1 = 7</b> … <b>7 x 5 = 35</b>.', start: c`for i in range(1, 6):
    `, sol: c`for i in range(1, 6):
    print(7, "x", i, "=", 7 * i)`, hint: 'print(7, "x", i, "=", 7 * i)' }
    ]),
    L(2, 'break & continue', [
      { t: 'Stop early with break', k: 'concept', code: c`for n in [3, 8, 12, 5, 20]:
    if n > 10:
        print("Found", n)
        break
    print("Checked", n)`, b: `<p><code>break</code> leaves the loop straight away. 5 and 20 are never checked.</p>` },
      { t: 'Skip ahead with continue', k: 'query', code: c`for n in range(1, 8):
    if n % 2 == 0:
        continue
    print(n)`, b: `<p><code>continue</code> skips the rest of this round and moves on to the next item. Here, even numbers are skipped.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print the numbers in <code>nums</code> one per line, but <b>stop</b> as soon as you reach a negative number.', start: c`nums = [4, 8, 15, -1, 16, 23]
`, sol: c`nums = [4, 8, 15, -1, 16, 23]
for n in nums:
    if n < 0:
        break
    print(n)`, hint: 'Inside the loop: if n < 0: break, then print(n).' }
    ]),
    L(2, 'Nested loops', [
      { t: 'A loop inside a loop', k: 'concept', code: c`for row in range(1, 4):
    for col in range(1, 4):
        print(row * col, end="\t")
    print()`, b: `<p>The inner loop runs completely for each round of the outer loop: 3 × 3 = 9 numbers. <code>"\t"</code> is a tab, which lines them up.</p>` },
      { t: 'Repeating text', k: 'query', code: c`print("ab" * 3)
print("-" * 20)`, b: `<p>Multiplying a string by a number repeats it. Handy for drawing lines and shapes.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print a triangle of stars with 4 rows: <b>*</b>, <b>**</b>, <b>***</b>, <b>****</b>.', start: c`for i in range(1, 5):
    `, sol: c`for i in range(1, 5):
    print("*" * i)`, hint: 'print("*" * i)' }
    ]),

    /* ===== 4. Collections ===== */
    L(3, 'Lists', [
      { t: 'Many values in one', k: 'concept', code: c`scores = [70, 85, 90]
print(scores[0], scores[-1])
print(len(scores))`, b: `<p>A <b>list</b> holds several values in order. In Memory, the variable points with an arrow to the list object, which shows each item and its position.</p>` },
      { t: 'Change, add, remove', k: 'query', code: c`scores = [70, 85, 90]
scores[0] = 75
scores.append(100)
scores.insert(1, 60)
last = scores.pop()
scores.remove(85)
print(scores, last)`, b: `<p>Lists can change. <code>append</code> adds to the end, <code>insert</code> at a position, <code>pop</code> removes and returns the last item, and <code>remove</code> deletes the first matching value. Step through to watch the list change.</p>` },
      { t: 'Slices of a list', k: 'query', code: c`nums = [10, 20, 30, 40, 50]
print(nums[1:3])
print(nums[:2], nums[-2:])
print(nums[::-1])`, b: `<p>Slices work the same as for strings, and give a new list. <code>[::-1]</code> steps backwards: a reversed copy.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Add <b>100</b> to the end of <code>scores</code>, then print the list and its length on separate lines.', start: c`scores = [70, 85, 90]
`, sol: c`scores = [70, 85, 90]
scores.append(100)
print(scores)
print(len(scores))`, hint: 'scores.append(100), then print(scores) and print(len(scores))' }
    ]),
    L(3, 'Shared lists (references)', [
      { t: 'Two names, one list', k: 'concept', code: c`a = [1, 2, 3]
b = a
b.append(4)
print(a)`, b: `<p>This surprises everyone once. <code>b = a</code> doesn't copy the list: both names now point at the <b>same</b> list, as the two arrows show. Change it through <code>b</code>, and <code>a</code> sees it too.</p>` },
      { t: 'Making a real copy', k: 'query', code: c`a = [1, 2, 3]
b = a.copy()
b.append(4)
print(a, b)`, b: `<p><code>.copy()</code> (or <code>a[:]</code>) makes a new list with the same items. Now there are two lists, and changing one leaves the other alone.</p>` },
      { t: 'sort() changes, sorted() copies', k: 'query', code: c`nums = [3, 1, 2]
new = sorted(nums)
print(nums, new)
nums.sort()
print(nums)
print(sum(nums), min(nums), max(nums))`, b: `<p><code>sorted(x)</code> returns a new sorted list. <code>x.sort()</code> sorts the list itself and returns nothing. <code>sum</code>, <code>min</code> and <code>max</code> work on any list of numbers.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Make <code>backup</code> a <b>copy</b> of <code>items</code> (not the same list), then append <b>"d"</b> to <code>items</code> and print both lists.', start: c`items = ["a", "b", "c"]
backup = items
items.append("d")
print(items)
print(backup)`, sol: c`items = ["a", "b", "c"]
backup = items.copy()
items.append("d")
print(items)
print(backup)`, hint: 'backup = items.copy()' }
    ]),
    L(3, 'Tuples', [
      { t: 'A fixed group of values', k: 'concept', code: c`point = (3, 4)
x, y = point
print(x, y)
print(point[0])`, b: `<p>A <b>tuple</b> is like a list in round brackets, but it can't be changed. It's used for small fixed groups, like coordinates. <code>x, y = point</code> <b>unpacks</b> it into names.</p>` },
      { t: 'Tuples can\'t change', k: 'change', code: c`point = (3, 4)
point[0] = 10`, b: `<p>Trying to change a tuple is a TypeError. If a group of values shouldn't change, a tuple protects it.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Unpack <code>color</code> into <b>r</b>, <b>g</b> and <b>b</b>, then print <b>g</b>.', start: c`color = (255, 128, 0)
`, sol: c`color = (255, 128, 0)
r, g, b = color
print(g)`, tests: c`assert (r, g, b) == (255, 128, 0), "r, g and b should come from color"`, hint: 'r, g, b = color' }
    ]),
    L(3, 'Dictionaries', [
      { t: 'Look up by key', k: 'concept', code: c`prices = {"Lamp": 40, "Desk": 120}
print(prices["Lamp"])
prices["Mug"] = 12
prices["Desk"] = 110
print(prices)`, b: `<p>A <b>dictionary</b> stores pairs: a <b>key</b> and its <b>value</b>. You look things up by key instead of by position. Assigning to a key adds it, or replaces its value.</p>` },
      { t: 'Looping over pairs', k: 'query', code: c`prices = {"Lamp": 40, "Desk": 120, "Mug": 12}
for name, price in prices.items():
    print(name, "costs", price)
print(list(prices.keys()))`, b: `<p><code>.items()</code> gives each key with its value. <code>.keys()</code> and <code>.values()</code> give just one side.</p>` },
      { t: 'Missing keys', k: 'query', code: c`prices = {"Lamp": 40}
print("Rug" in prices)
print(prices.get("Rug"))
print(prices.get("Rug", 0))
print(prices["Rug"])`, b: `<p>Asking for a key that isn't there with <code>[ ]</code> is a <code>KeyError</code> (the last line). Check first with <code>in</code>, or use <code>.get()</code>, which returns None or a default instead.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Count how many times each word appears in <code>words</code> using a dictionary, then print the dictionary. Expected: <b>{\'red\': 2, \'blue\': 1, \'green\': 1}</b>', start: c`words = ["red", "blue", "red", "green"]
counts = {}
`, sol: c`words = ["red", "blue", "red", "green"]
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)`, hint: 'In a loop: counts[w] = counts.get(w, 0) + 1' }
    ]),
    L(3, 'Sets', [
      { t: 'Unique values only', k: 'concept', code: c`tags = {"sale", "new", "sale"}
print(tags)
tags.add("gift")
print(len(tags), "new" in tags)
print(set([1, 1, 2, 3, 3]))`, b: `<p>A <b>set</b> keeps each value once and has no order. Turning a list into a set is a quick way to remove duplicates.</p>` },
      { t: 'Combine sets', k: 'query', code: c`a = {"Asha", "Ben", "Chen"}
b = {"Ben", "Dana"}
print(a | b)
print(a & b)
print(a - b)`, b: `<p><code>|</code> is the union (in either), <code>&amp;</code> the intersection (in both), and <code>-</code> the difference (in the first only).</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print a <b>sorted list</b> of the names that appear in <b>both</b> lists.', start: c`club = ["Asha", "Ben", "Chen", "Dana"]
team = ["Dana", "Eli", "Asha"]
`, sol: c`club = ["Asha", "Ben", "Chen", "Dana"]
team = ["Dana", "Eli", "Asha"]
print(sorted(set(club) & set(team)))`, hint: 'sorted(set(club) & set(team))' }
    ]),

    /* ===== 5. Functions ===== */
    L(4, 'Defining functions', [
      { t: 'Name a piece of code', k: 'concept', code: c`def greet(name):
    print("Hello,", name)

greet("Asha")
greet("Ben")`, b: `<p><code>def</code> creates a <b>function</b>: a named block you can run whenever you like. Defining it runs nothing yet. Each <i>call</i> runs the body, and Memory shows a new frame for it with its own <code>name</code>.</p>` },
      { t: 'Giving back a value', k: 'query', code: c`def area(width, height):
    return width * height

a = area(3, 4)
print(a)
print(area(2, 5) + 1)`, b: `<p><code>return</code> ends the function and hands a value back to whoever called it. The call <code>area(3, 4)</code> is then replaced by 12.</p>` },
      { t: 'print is not return', k: 'query', code: c`def shout(text):
    print(text.upper())

result = shout("hi")
print(result)`, b: `<p><code>shout</code> prints, but returns nothing, so <code>result</code> is <code>None</code>. Use return when the caller needs the value.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a function <b>square(n)</b> that <b>returns</b> n times n.', start: c`def square(n):
    `, sol: c`def square(n):
    return n * n`, tests: c`assert square(3) == 9, "square(3) should return 9"
assert square(0) == 0, "square(0) should return 0"
assert square(-4) == 16, "square(-4) should return 16"`, hint: 'return n * n' }
    ]),
    L(4, 'Parameters & defaults', [
      { t: 'Default values', k: 'concept', code: c`def greet(name, greeting="Hello"):
    print(greeting + ",", name)

greet("Asha")
greet("Ben", "Welcome")`, b: `<p>A parameter can have a <b>default</b>, used when the caller leaves it out.</p>` },
      { t: 'Naming the arguments', k: 'query', code: c`def order(item, qty=1, gift=False):
    print(qty, item, "(gift)" if gift else "")

order("Mug")
order("Lamp", gift=True)
order(qty=3, item="Rug")`, b: `<p><b>Keyword arguments</b> name the parameter at the call, so the order doesn't matter and long calls stay readable.</p><p><code>x if condition else y</code> is a one-line if.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write <b>price_with_tax(price, rate=0.18)</b> that returns the price plus tax, rounded to 2 decimal places.', start: c`def price_with_tax(price, rate=0.18):
    `, sol: c`def price_with_tax(price, rate=0.18):
    return round(price * (1 + rate), 2)`, tests: c`assert price_with_tax(100) == 118.0, "price_with_tax(100) should be 118.0"
assert price_with_tax(50, 0.05) == 52.5, "price_with_tax(50, 0.05) should be 52.5"
assert price_with_tax(9.99) == 11.79, "price_with_tax(9.99) should be 11.79"`, hint: 'return round(price * (1 + rate), 2)' }
    ]),
    L(4, 'Scope: local & global', [
      { t: 'Each call has its own variables', k: 'concept', code: c`total = 100

def add_tax(amount):
    total = round(amount * 1.1, 2)
    return total

print(add_tax(50))
print(total)`, b: `<p>The <code>total</code> inside the function is a <b>local</b> variable in the function's own frame. It's a different variable from the <b>global</b> <code>total</code>, which stays 100. Step through to see two frames.</p>` },
      { t: 'Prefer return over global', k: 'query', code: c`count = 0

def bump():
    global count
    count += 1

bump()
bump()
print(count)`, b: `<p><code>global</code> lets a function change a global variable. It works, but it makes code harder to follow. Passing values in and returning results is usually better.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Rewrite <b>add_to(total, amount)</b> so it <b>returns</b> the new total instead of changing a global.', start: c`total = 10

def add_to(total, amount):
    `, sol: c`def add_to(total, amount):
    return total + amount`, tests: c`assert add_to(10, 5) == 15, "add_to(10, 5) should return 15"
assert add_to(0, 0) == 0, "add_to(0, 0) should return 0"`, hint: 'return total + amount' }
    ]),
    L(4, 'Recursion', [
      { t: 'A function that calls itself', k: 'concept', code: c`def countdown(n):
    if n == 0:
        print("Go!")
        return
    print(n)
    countdown(n - 1)

countdown(3)`, b: `<p>A <b>recursive</b> function calls itself on a smaller problem. Step through and watch the frames stack up, each with its own <code>n</code>, until <code>n == 0</code> stops it: the <b>base case</b>.</p>` },
      { t: 'Results on the way back', k: 'query', code: c`def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(4))`, b: `<p>Each frame waits for the one it called to return, then multiplies. 4 × 3 × 2 × 1 = 24. Without a base case, the frames would pile up until Python stops with a <code>RecursionError</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a recursive <b>sum_to(n)</b> that returns 1 + 2 + … + n (and 0 for n = 0).', start: c`def sum_to(n):
    `, sol: c`def sum_to(n):
    if n == 0:
        return 0
    return n + sum_to(n - 1)`, tests: c`assert sum_to(0) == 0, "sum_to(0) should be 0"
assert sum_to(4) == 10, "sum_to(4) should be 10"
assert sum_to(10) == 55, "sum_to(10) should be 55"`, hint: 'Base case: if n == 0: return 0. Otherwise return n + sum_to(n - 1).' }
    ]),

    /* ===== 6. Text & Data ===== */
    L(5, 'String methods', [
      { t: 'Clean up text', k: 'concept', code: c`raw = "  Hello World  "
print(raw.strip())
print(raw.lower())
print(raw.replace("World", "Python"))`, b: `<p>Strings come with <b>methods</b>: <code>strip</code> trims spaces from the ends, <code>lower</code>/<code>upper</code> change case, and <code>replace</code> swaps text. Each returns a new string.</p>` },
      { t: 'Split and join', k: 'query', code: c`line = "red,green,blue"
parts = line.split(",")
print(parts)
print(" + ".join(parts))
print("hello".startswith("he"), "hello".count("l"))`, b: `<p><code>split</code> breaks text into a list; <code>join</code> glues a list back into text with a separator between items.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Turn <code>title</code> into <b>hello-world</b>: trimmed, lower case, with the space replaced by a dash.', start: c`title = "  Hello World  "
`, sol: c`title = "  Hello World  "
print(title.strip().lower().replace(" ", "-"))`, hint: 'Methods can be chained: title.strip().lower().replace(" ", "-")' }
    ]),
    L(5, 'f-strings', [
      { t: 'Put values inside text', k: 'concept', code: c`name = "Lamp"
price = 40
print(f"{name} costs {price} dollars")
print(f"Two cost {price * 2}")`, b: `<p>Put an <code>f</code> before the quotes, and anything in <code>{ }</code> is worked out and inserted. No <code>str()</code> or <code>+</code> needed.</p>` },
      { t: 'Formatting numbers', k: 'query', code: c`total = 1234.5
print(f"{total:.2f}")
print(f"{total:,.2f}")
print(f"[{7:>4}]", f"[{7:<4}]")
print(f"{0.256:.0%}")`, b: `<p>After a colon you can say how to format: <code>.2f</code> means 2 decimal places, <code>,</code> adds thousands separators, <code>&gt;4</code> right-aligns in 4 spaces, and <code>%</code> shows a percentage.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print <b>Total: 1,234.50</b> using an f-string and the variable <code>total</code>.', start: c`total = 1234.5
`, sol: c`total = 1234.5
print(f"Total: {total:,.2f}")`, hint: 'f"Total: {total:,.2f}"' }
    ]),
    L(5, 'List comprehensions', [
      { t: 'Build a list in one line', k: 'concept', code: c`squares = [n * n for n in range(1, 6)]
print(squares)`, b: `<p>A <b>list comprehension</b> builds a new list from a loop in one line: "n times n, for each n in 1 to 5".</p>` },
      { t: 'With a filter', k: 'query', code: c`nums = [5, 12, 7, 20, 3]
big = [n for n in nums if n > 6]
doubled = [n * 2 for n in nums]
print(big, doubled)`, b: `<p>Add <code>if</code> at the end to keep only some items. This replaces the common "empty list, loop, append" pattern.</p>` },
      { t: 'Dictionaries too', k: 'query', code: c`words = ["sun", "moon", "star"]
lengths = {w: len(w) for w in words}
print(lengths)`, b: `<p>Curly brackets with <code>key: value</code> build a dictionary the same way.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Use a list comprehension to make <b>lengths</b>: the length of each name in <code>names</code>. Then print it.', start: c`names = ["Asha", "Ben", "Chen"]
`, sol: c`names = ["Asha", "Ben", "Chen"]
lengths = [len(n) for n in names]
print(lengths)`, tests: c`assert lengths == [4, 3, 4], "lengths should be [4, 3, 4]"`, hint: '[len(n) for n in names]' }
    ]),
    L(5, 'enumerate & zip', [
      { t: 'Count while you loop', k: 'concept', code: c`for i, name in enumerate(["Asha", "Ben", "Chen"], start=1):
    print(i, name)`, b: `<p><code>enumerate</code> gives each item together with its number, so you don't need a separate counter.</p>` },
      { t: 'Walk two lists together', k: 'query', code: c`names = ["Asha", "Ben", "Chen"]
scores = [91, 78, 85]
for name, score in zip(names, scores):
    print(f"{name}: {score}")
print(dict(zip(names, scores)))`, b: `<p><code>zip</code> pairs up items from several lists by position. It stops at the shortest list.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print the tasks as a numbered list: <b>1. Shop</b>, <b>2. Cook</b>, <b>3. Read</b>.', start: c`tasks = ["Shop", "Cook", "Read"]
`, sol: c`tasks = ["Shop", "Cook", "Read"]
for i, task in enumerate(tasks, start=1):
    print(f"{i}. {task}")`, hint: 'for i, task in enumerate(tasks, start=1): print(f"{i}. {task}")' }
    ]),
    L(5, 'Sorting with key & lambda', [
      { t: 'Sort by something else', k: 'concept', code: c`words = ["banana", "kiwi", "apple"]
print(sorted(words))
print(sorted(words, key=len))
print(sorted(words, reverse=True))`, b: `<p><code>key=</code> tells <code>sorted</code> what to compare. <code>key=len</code> sorts by length instead of alphabetically.</p>` },
      { t: 'Small functions with lambda', k: 'query', code: c`products = [("Lamp", 40), ("Mug", 12), ("Desk", 120)]
by_price = sorted(products, key=lambda p: p[1])
print(by_price)
print(max(products, key=lambda p: p[1]))`, b: `<p><code>lambda p: p[1]</code> is a tiny unnamed function: given a product, return its price. It's handy for <code>key=</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Print the product <b>names</b> from cheapest to most expensive, one per line.', start: c`products = [("Lamp", 40), ("Mug", 12), ("Desk", 120), ("Rug", 60)]
`, sol: c`products = [("Lamp", 40), ("Mug", 12), ("Desk", 120), ("Rug", 60)]
for name, price in sorted(products, key=lambda p: p[1]):
    print(name)`, hint: 'Loop over sorted(products, key=lambda p: p[1]) and print the name.' }
    ]),

    /* ===== 7. Errors & Exceptions ===== */
    L(6, 'try & except', [
      { t: 'Catch an error', k: 'concept', code: c`text = "abc"
try:
    n = int(text)
    print("Number:", n)
except ValueError:
    print("That's not a number")
print("Still running")`, b: `<p>Code inside <code>try</code> runs normally. If an error happens, Python jumps to the matching <code>except</code> instead of stopping the program.</p>` },
      { t: 'Several kinds of error', k: 'query', code: c`for value in ["10", "abc", "0"]:
    try:
        print(100 / int(value))
    except ValueError:
        print(value, "isn't a number")
    except ZeroDivisionError as e:
        print("Problem:", e)`, b: `<p>Each <code>except</code> handles one kind of error. <code>as e</code> gives you the error itself, with its message.</p>` },
      { t: 'else and finally', k: 'query', code: c`try:
    n = int("42")
except ValueError:
    print("bad input")
else:
    print("worked:", n)
finally:
    print("this always runs")`, b: `<p><code>else</code> runs only if nothing went wrong. <code>finally</code> always runs, error or not, which is useful for clean-up.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write <b>safe_divide(a, b)</b> that returns a / b, or <b>None</b> if b is zero. Use try/except.', start: c`def safe_divide(a, b):
    `, sol: c`def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None`, tests: c`assert safe_divide(10, 2) == 5, "safe_divide(10, 2) should be 5"
assert safe_divide(1, 0) is None, "safe_divide(1, 0) should be None"`, hint: 'try: return a / b, then except ZeroDivisionError: return None' }
    ]),
    L(6, 'Raising errors', [
      { t: 'Refuse bad values', k: 'change', code: c`def set_age(age):
    if age < 0:
        raise ValueError("age can't be negative")
    return age

print(set_age(30))
print(set_age(-5))`, b: `<p><code>raise</code> creates an error on purpose. It's how a function says "I can't do that", rather than quietly carrying on with a bad value.</p>` },
      { t: 'Your own error types', k: 'query', code: c`class OutOfStock(Exception):
    pass

def buy(stock):
    if stock == 0:
        raise OutOfStock("sold out")
    return stock - 1

try:
    buy(0)
except OutOfStock as e:
    print("Sorry:", e)`, b: `<p>A class based on <code>Exception</code> makes a new error type, so callers can catch exactly that problem.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write <b>withdraw(balance, amount)</b>: return the new balance, but <b>raise ValueError</b> if the amount is more than the balance.', start: c`def withdraw(balance, amount):
    `, sol: c`def withdraw(balance, amount):
    if amount > balance:
        raise ValueError("not enough money")
    return balance - amount`, tests: c`assert withdraw(100, 30) == 70, "withdraw(100, 30) should return 70"
try:
    withdraw(10, 50)
    raise AssertionError("withdraw(10, 50) should raise ValueError")
except ValueError:
    pass`, hint: 'if amount > balance: raise ValueError("not enough money")' }
    ]),

    /* ===== 8. Objects & Classes ===== */
    L(7, 'Classes & objects', [
      { t: 'A blueprint for objects', k: 'concept', code: c`class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

rex = Dog("Rex", 3)
print(rex.name, rex.age)`, b: `<p>A <b>class</b> is a blueprint. Calling it, <code>Dog("Rex", 3)</code>, makes an <b>object</b> and runs <code>__init__</code> to set it up. <code>self</code> is the object being set up, and <code>self.name = …</code> stores an <b>attribute</b> on it.</p>` },
      { t: 'Many objects, one class', k: 'query', code: c`class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

rex = Dog("Rex", 3)
bo = Dog("Bo", 5)
bo.age += 1
print(rex.age, bo.age)`, b: `<p>Each object keeps its own attributes: changing Bo doesn't touch Rex. Memory shows two separate objects.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a class <b>Book</b> whose <code>__init__</code> stores <b>title</b> and <b>author</b>. Make one and print <b>Dune by Frank Herbert</b>.', start: c`class Book:
    def __init__(self, title, author):


b = Book("Dune", "Frank Herbert")
print(b.title, "by", b.author)`, sol: c`class Book:
    def __init__(self, title, author):
        self.title = title
        self.author = author

b = Book("Dune", "Frank Herbert")
print(b.title, "by", b.author)`, hint: 'self.title = title and self.author = author' }
    ]),
    L(7, 'Methods', [
      { t: 'Functions that belong to an object', k: 'concept', code: c`class Account:
    def __init__(self, owner):
        self.owner = owner
        self.balance = 0

    def deposit(self, amount):
        self.balance += amount
        return self.balance

acc = Account("Asha")
acc.deposit(50)
acc.deposit(25)
print(acc.balance)`, b: `<p>A <b>method</b> is a function defined in a class. <code>acc.deposit(50)</code> calls it with <code>self</code> set to <code>acc</code>, so it can read and change that object's attributes.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a class <b>Counter</b> with a <b>value</b> attribute starting at 0, an <b>increment()</b> method that adds 1, and a <b>reset()</b> method that sets it back to 0.', start: c`class Counter:
    def __init__(self):
        `, sol: c`class Counter:
    def __init__(self):
        self.value = 0

    def increment(self):
        self.value += 1

    def reset(self):
        self.value = 0`, tests: c`c = Counter()
assert c.value == 0, "a new Counter should start at 0"
c.increment(); c.increment()
assert c.value == 2, "after two increments, value should be 2"
c.reset()
assert c.value == 0, "reset() should set value back to 0"`, hint: 'def increment(self): self.value += 1' }
    ]),
    L(7, 'Inheritance', [
      { t: 'Build on another class', k: 'concept', code: c`class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Cat(Animal):
    def speak(self):
        return "Meow"

for pet in [Animal("Generic"), Cat("Tom")]:
    print(pet.name, "says", pet.speak())`, b: `<p><code>class Cat(Animal)</code> makes Cat a kind of Animal: it gets Animal's methods for free. Defining <code>speak</code> again <b>overrides</b> it for cats only.</p>` },
      { t: 'Extend with super()', k: 'query', code: c`class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, trick):
        super().__init__(name)
        self.trick = trick

d = Dog("Rex", "sit")
print(d.name, d.trick)`, b: `<p><code>super()</code> calls the parent's version of a method, so Dog can reuse Animal's set-up and then add its own attribute.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Make <b>Square</b> a subclass of <b>Rectangle</b> whose <code>__init__</code> takes one <b>side</b> and calls the parent with it twice.', start: c`class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square(Rectangle):
    `, sol: c`class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square(Rectangle):
    def __init__(self, side):
        super().__init__(side, side)`, tests: c`s = Square(4)
assert isinstance(s, Rectangle), "Square should be a subclass of Rectangle"
assert s.area() == 16, "Square(4).area() should be 16"`, hint: 'def __init__(self, side): super().__init__(side, side)' }
    ]),
    L(7, 'Special methods', [
      { t: 'How objects print', k: 'concept', code: c`class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __str__(self):
        return f"({self.x}, {self.y})"

    def __eq__(self, other):
        return self.x == other.x and self.y == other.y

p = Point(3, 4)
print(p)
print(p == Point(3, 4))`, b: `<p>Methods with double underscores are <b>special methods</b>: Python calls them for you. <code>__str__</code> decides what <code>print</code> shows, and <code>__eq__</code> decides what <code>==</code> means.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Give <b>Money</b> a <code>__str__</code> that returns the amount like <b>$12.50</b>.', start: c`class Money:
    def __init__(self, amount):
        self.amount = amount

print(Money(12.5))`, sol: c`class Money:
    def __init__(self, amount):
        self.amount = amount

    def __str__(self):
        return f"${'$'}{self.amount:.2f}"

print(Money(12.5))`, tests: c`assert str(Money(3)) == "$3.00", "str(Money(3)) should be $3.00"`, hint: 'def __str__(self): return f"${self.amount:.2f}"' }
    ]),

    /* ===== 9. Modules, Files & Generators ===== */
    L(8, 'Importing modules', [
      { t: 'Use code others wrote', k: 'concept', code: c`import math
print(math.sqrt(16))
print(math.pi)
print(math.floor(2.7), math.ceil(2.1))`, b: `<p>A <b>module</b> is a file of ready-made code. <code>import math</code> loads Python's maths module, and <code>math.sqrt</code> uses something from it.</p>` },
      { t: 'Import just what you need', k: 'query', code: c`from random import choice, randint
import random
random.seed(1)
print(choice(["rock", "paper", "scissors"]))
print(randint(1, 6))`, b: `<p><code>from module import name</code> lets you use a name without the prefix. The <code>random</code> module picks values at random; <code>seed</code> makes the picks repeat the same way each run.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Use the <b>math</b> module to print the hypotenuse of a right triangle with sides 3 and 4 (it\'s <b>5.0</b>).', start: c`import math
`, sol: c`import math
print(math.sqrt(3 ** 2 + 4 ** 2))`, hint: 'math.sqrt(3 ** 2 + 4 ** 2), or math.hypot(3, 4)' }
    ]),
    L(8, 'Reading & writing files', [
      { t: 'Write a file, read it back', k: 'concept', code: c`with open("notes.txt", "w") as f:
    f.write("first line\n")
    f.write("second line\n")

with open("notes.txt") as f:
    print(f.read())`, b: `<p><code>open(name, "w")</code> opens a file for writing (replacing what was there); without a mode it opens for reading. <code>with</code> closes the file automatically when the block ends.</p><p>Files here live in a sandbox in your browser and are cleared on each run.</p>` },
      { t: 'Line by line, and appending', k: 'query', code: c`with open("log.txt", "w") as f:
    f.write("start\n")
with open("log.txt", "a") as f:
    f.write("more\n")

with open("log.txt") as f:
    for line in f:
        print("->", line.strip())`, b: `<p>Mode <code>"a"</code> adds to the end instead of replacing. Looping over a file gives one line at a time; <code>strip()</code> removes the newline character.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write the three lines <b>apple</b>, <b>banana</b>, <b>cherry</b> to <b>fruit.txt</b>, then read the file back and print how many lines it has (<b>3</b>).', start: c`with open("fruit.txt", "w") as f:
    `, sol: c`with open("fruit.txt", "w") as f:
    f.write("apple\nbanana\ncherry\n")

with open("fruit.txt") as f:
    print(len(f.readlines()))`, tests: c`assert open("fruit.txt").read().split() == ["apple", "banana", "cherry"], "fruit.txt should hold apple, banana and cherry, one per line"`, hint: 'Write each word followed by "\\n", then len(f.readlines()).' }
    ]),
    L(8, 'Generators', [
      { t: 'Values one at a time', k: 'concept', code: c`def count_up(limit):
    n = 1
    while n <= limit:
        yield n
        n += 1

for x in count_up(3):
    print("got", x)`, b: `<p>A function with <code>yield</code> is a <b>generator</b>. Each <code>yield</code> hands back one value and <i>pauses</i> the function, keeping its variables. Step through and watch its frame come and go.</p>` },
      { t: 'Asking for the next value', k: 'query', code: c`def colors():
    yield "red"
    yield "green"

g = colors()
print(next(g))
print(next(g))
print(list(colors()))`, b: `<p><code>next()</code> runs the generator to its next <code>yield</code>. Generators make values only when asked, so they can handle huge or endless sequences.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a generator <b>evens(limit)</b> that yields the even numbers from 0 up to, but not including, limit.', start: c`def evens(limit):
    `, sol: c`def evens(limit):
    for n in range(0, limit, 2):
        yield n`, tests: c`assert list(evens(10)) == [0, 2, 4, 6, 8], "list(evens(10)) should be [0, 2, 4, 6, 8]"
assert list(evens(1)) == [0], "list(evens(1)) should be [0]"`, hint: 'for n in range(0, limit, 2): yield n' }
    ]),

    /* ===== 10. Advanced Functions ===== */
    L(9, '*args & **kwargs', [
      { t: 'Any number of arguments', k: 'concept', code: c`def total(*nums):
    print(nums)
    return sum(nums)

print(total(1, 2, 3))
print(total())`, b: `<p><code>*nums</code> collects any number of positional arguments into a tuple.</p>` },
      { t: 'Named extras', k: 'query', code: c`def profile(name, **details):
    print(name, details)

profile("Asha", city="Chennai", role="admin")
data = [1, 2, 3]
print(*data)`, b: `<p><code>**details</code> collects extra keyword arguments into a dictionary. Going the other way, <code>*data</code> in a call spreads a list out into separate arguments.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write <b>average(*nums)</b> that returns the average of its arguments, or <b>0</b> if there are none.', start: c`def average(*nums):
    `, sol: c`def average(*nums):
    if not nums:
        return 0
    return sum(nums) / len(nums)`, tests: c`assert average(2, 4, 6) == 4, "average(2, 4, 6) should be 4"
assert average() == 0, "average() should be 0"
assert average(5) == 5, "average(5) should be 5"`, hint: 'if not nums: return 0, otherwise sum(nums) / len(nums)' }
    ]),
    L(9, 'Closures', [
      { t: 'Functions that remember', k: 'concept', code: c`def make_multiplier(factor):
    def multiply(x):
        return x * factor
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(5), triple(5))`, b: `<p>Functions are values: they can be created inside other functions and returned. The inner function keeps access to <code>factor</code> even after <code>make_multiplier</code> has finished. That's a <b>closure</b>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write <b>make_counter()</b> that returns a function; each call of that function returns the next number: 1, then 2, then 3.', start: c`def make_counter():
    count = 0
    def next_number():
        `, sol: c`def make_counter():
    count = 0
    def next_number():
        nonlocal count
        count += 1
        return count
    return next_number`, tests: c`c = make_counter()
assert [c(), c(), c()] == [1, 2, 3], "calls should return 1, 2, 3"
d = make_counter()
assert d() == 1, "a new counter should start again at 1"`, hint: '“nonlocal count” lets the inner function change count. Then count += 1 and return count; finally return next_number.' }
    ]),
    L(9, 'Decorators', [
      { t: 'Wrap a function', k: 'concept', code: c`def announce(func):
    def wrapper(*args):
        print("Calling", func.__name__)
        result = func(*args)
        print("Done")
        return result
    return wrapper

@announce
def add(a, b):
    return a + b

print(add(2, 3))`, b: `<p>A <b>decorator</b> takes a function and returns a new one that wraps it. <code>@announce</code> above <code>def add</code> means <code>add = announce(add)</code>: the extra printing happens around every call.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a decorator <b>shout</b> that makes the wrapped function\'s result UPPER CASE.', start: c`def shout(func):
    def wrapper(*args):


@shout
def greet(name):
    return "hello " + name

print(greet("asha"))`, sol: c`def shout(func):
    def wrapper(*args):
        return func(*args).upper()
    return wrapper

@shout
def greet(name):
    return "hello " + name

print(greet("asha"))`, tests: c`assert greet("ben") == "HELLO BEN", "greet('ben') should return HELLO BEN"`, hint: 'In wrapper: return func(*args).upper(). Then return wrapper.' }
    ]),
    L(9, 'Project: a shopping cart', [
      { t: 'Putting it together', k: 'concept', code: c`class Cart:
    def __init__(self):
        self.items = {}

    def add(self, name, price, qty=1):
        old = self.items.get(name, (price, 0))[1]
        self.items[name] = (price, old + qty)

    def total(self):
        return sum(p * q for p, q in self.items.values())

    def __str__(self):
        lines = [f"{n:<6} x{q}  {p * q:>7.2f}" for n, (p, q) in self.items.items()]
        return "\n".join(lines + [f"Total     {self.total():>7.2f}"])

cart = Cart()
cart.add("Lamp", 40)
cart.add("Mug", 12.5, 2)
cart.add("Lamp", 40)
print(cart)`, b: `<p>A small program using most of the course: a class, a dictionary of tuples, default arguments, <code>.get()</code>, a generator expression in <code>sum()</code>, a list comprehension, f-string formatting and <code>__str__</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Add a method <b>remove(name)</b> to Cart that deletes an item if it\'s there, and does nothing otherwise.', start: c`class Cart:
    def __init__(self):
        self.items = {}

    def add(self, name, price, qty=1):
        old = self.items.get(name, (price, 0))[1]
        self.items[name] = (price, old + qty)

    def total(self):
        return sum(p * q for p, q in self.items.values())

    def remove(self, name):
        `, sol: c`class Cart:
    def __init__(self):
        self.items = {}

    def add(self, name, price, qty=1):
        old = self.items.get(name, (price, 0))[1]
        self.items[name] = (price, old + qty)

    def total(self):
        return sum(p * q for p, q in self.items.values())

    def remove(self, name):
        if name in self.items:
            del self.items[name]`, tests: c`cart = Cart()
cart.add("Lamp", 40)
cart.add("Mug", 10, 2)
cart.remove("Lamp")
assert cart.total() == 20, "after removing Lamp, the total should be 20"
cart.remove("Nothing")
assert cart.total() == 20, "removing an item that isn't there should do nothing"`, hint: 'if name in self.items: del self.items[name]' }
    ])
  ];
  const API = { CHAPTERS, LESSONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
