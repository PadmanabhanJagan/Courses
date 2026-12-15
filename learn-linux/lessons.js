/* Learn Linux: lessons. Facts follow the GNU manuals (bash, coreutils, grep, sed, gawk, tar, findutils), the Linux man-pages
   project (man7.org), the Filesystem Hierarchy Standard, systemd's manuals and the OpenSSH manuals. Each lesson links its sources. */
(function (root) {
  const M = (sec, n) => `https://man7.org/linux/man-pages/man${sec}/${n}.${sec}.html`;
  const B = n => `https://www.gnu.org/software/bash/manual/html_node/${n}.html`;
  const CU = n => `https://www.gnu.org/software/coreutils/manual/html_node/${n}.html`;
  const SRC = {
    intro: ['What is a shell? · GNU Bash manual', B('What-is-a-Shell_003f')],
    simple: ['Simple Commands · GNU Bash manual', B('Simple-Commands')],
    ls: ['ls(1) · Linux manual page', M(1, 'ls')],
    lsinv: ['ls invocation · GNU Coreutils', CU('ls-invocation')],
    man: ['man(1) · Linux manual page', M(1, 'man')],
    manpages: ['man-pages(7): sections of the manual', M(7, 'man-pages')],
    cd: ['Bourne Shell Builtins (cd, pwd) · GNU Bash manual', B('Bourne-Shell-Builtins')],
    tilde: ['Tilde Expansion · GNU Bash manual', B('Tilde-Expansion')],
    path: ['path_resolution(7) · Linux manual page', M(7, 'path_resolution')],
    cat: ['cat(1) · Linux manual page', M(1, 'cat')],
    head: ['head invocation · GNU Coreutils', CU('head-invocation')],
    tail: ['tail invocation · GNU Coreutils', CU('tail-invocation')],
    less: ['less(1) · Linux manual page', M(1, 'less')],
    touch: ['touch(1) · Linux manual page', M(1, 'touch')],
    mkdir: ['mkdir invocation · GNU Coreutils', CU('mkdir-invocation')],
    cp: ['cp invocation · GNU Coreutils', CU('cp-invocation')],
    mv: ['mv invocation · GNU Coreutils', CU('mv-invocation')],
    rm: ['rm invocation · GNU Coreutils', CU('rm-invocation')],
    rmdir: ['rmdir invocation · GNU Coreutils', CU('rmdir-invocation')],
    glob: ['Filename Expansion · GNU Bash manual', B('Filename-Expansion')],
    pattern: ['Pattern Matching · GNU Bash manual', B('Pattern-Matching')],
    ln: ['ln invocation · GNU Coreutils', CU('ln-invocation')],
    symlink: ['symlink(7) · Linux manual page', M(7, 'symlink')],
    fhs: ['Filesystem Hierarchy Standard 3.0, chapter 3 · Linux Foundation', 'https://refspecs.linuxfoundation.org/FHS_3.0/fhs/ch03.html'],
    hier: ['hier(7): description of the filesystem hierarchy', M(7, 'hier')],
    stat: ['stat(1) · Linux manual page', M(1, 'stat')],
    inode: ['inode(7): file types and modes', M(7, 'inode')],
    find: ['GNU Findutils manual: Finding Files', 'https://www.gnu.org/software/findutils/manual/html_mono/find.html'],
    findman: ['find(1) · Linux manual page', M(1, 'find')],
    df: ['df invocation · GNU Coreutils', CU('df-invocation')],
    du: ['du invocation · GNU Coreutils', CU('du-invocation')],
    redir: ['Redirections · GNU Bash manual', B('Redirections')],
    pipes: ['Pipelines · GNU Bash manual', B('Pipelines')],
    grep: ['GNU grep manual', 'https://www.gnu.org/software/grep/manual/grep.html'],
    sort: ['sort invocation · GNU Coreutils', CU('sort-invocation')],
    uniq: ['uniq invocation · GNU Coreutils', CU('uniq-invocation')],
    cut: ['cut invocation · GNU Coreutils', CU('cut-invocation')],
    wc: ['wc invocation · GNU Coreutils', CU('wc-invocation')],
    tr: ['tr invocation · GNU Coreutils', CU('tr-invocation')],
    sed: ['GNU sed manual', 'https://www.gnu.org/software/sed/manual/sed.html'],
    awk: ['The GNU Awk User\'s Guide', 'https://www.gnu.org/software/gawk/manual/gawk.html'],
    passwd: ['passwd(5): the password file', M(5, 'passwd')],
    id: ['id(1) · Linux manual page', M(1, 'id')],
    cred: ['credentials(7): users and groups', M(7, 'credentials')],
    modes: ['File permissions: Mode Structure · GNU Coreutils', CU('Mode-Structure')],
    symb: ['Symbolic Modes · GNU Coreutils', CU('Symbolic-Modes')],
    numeric: ['Numeric Modes · GNU Coreutils', CU('Numeric-Modes')],
    chmod: ['chmod(1) · Linux manual page', M(1, 'chmod')],
    chown: ['chown(1) · Linux manual page', M(1, 'chown')],
    sudo: ['sudo manual · sudo.ws', 'https://www.sudo.ws/docs/man/sudo.man/'],
    shadow: ['shadow(5): the shadowed password file', M(5, 'shadow')],
    sticky: ['inode(7): the sticky bit (S_ISVTX)', M(7, 'inode')],
    ps: ['ps(1) · Linux manual page', M(1, 'ps')],
    top: ['top(1) · Linux manual page', M(1, 'top')],
    pgrep: ['pgrep(1) · Linux manual page', M(1, 'pgrep')],
    kill: ['kill(1) · Linux manual page', M(1, 'kill')],
    signal: ['signal(7): overview of signals', M(7, 'signal')],
    exit: ['Exit Status · GNU Bash manual', B('Exit-Status')],
    lists: ['Lists of Commands (&&, ||, ;) · GNU Bash manual', B('Lists')],
    params: ['Shell Parameters · GNU Bash manual', B('Shell-Parameters')],
    quoting: ['Quoting · GNU Bash manual', B('Quoting')],
    env: ['Environment · GNU Bash manual', B('Environment')],
    environ: ['environ(7): user environment', M(7, 'environ')],
    scripts: ['Shell Scripts · GNU Bash manual', B('Shell-Scripts')],
    posparams: ['Positional Parameters · GNU Bash manual', B('Positional-Parameters')],
    cond: ['Conditional Constructs · GNU Bash manual', B('Conditional-Constructs')],
    condexp: ['Bash Conditional Expressions · GNU Bash manual', B('Bash-Conditional-Expressions')],
    loops: ['Looping Constructs · GNU Bash manual', B('Looping-Constructs')],
    cmdsub: ['Command Substitution · GNU Bash manual', B('Command-Substitution')],
    arith: ['Arithmetic Expansion · GNU Bash manual', B('Arithmetic-Expansion')],
    apt: ['apt(8) · Ubuntu manpages', 'https://manpages.ubuntu.com/manpages/noble/man8/apt.8.html'],
    ubpkg: ['Package management · Ubuntu Server documentation', 'https://documentation.ubuntu.com/server/how-to/software/package-management/'],
    systemctl: ['systemctl(1) · Linux manual page', M(1, 'systemctl')],
    journalctl: ['journalctl(1) · Linux manual page', M(1, 'journalctl')],
    crontab5: ['crontab(5): the cron schedule format', 'https://manpages.debian.org/unstable/cron/crontab.5.en.html'],
    crontab1: ['crontab(1) · Debian manpages', 'https://manpages.debian.org/unstable/cron/crontab.1.en.html'],
    tar: ['GNU tar manual', 'https://www.gnu.org/software/tar/manual/tar.html'],
    ip: ['ip(8) · Linux manual page', M(8, 'ip')],
    ipaddr: ['ip-address(8) · Linux manual page', M(8, 'ip-address')],
    iproute: ['ip-route(8) · Linux manual page', M(8, 'ip-route')],
    ping: ['ping(8) · Linux manual page', M(8, 'ping')],
    hosts: ['hosts(5): static table lookup for hostnames', M(5, 'hosts')],
    curl: ['curl man page · curl.se', 'https://curl.se/docs/manpage.html'],
    sshkeygen: ['ssh-keygen(1) · OpenBSD manual pages', 'https://man.openbsd.org/ssh-keygen'],
    ssh: ['ssh(1) · OpenBSD manual pages', 'https://man.openbsd.org/ssh'],
    openssh95: ['OpenSSH 9.5 release notes', 'https://www.openssh.com/txt/release-9.5'],
    uname: ['uname(1) · Linux manual page', M(1, 'uname')]
  };
  const CHAPTERS = ['First steps', 'Files & folders', 'The filesystem', 'Text power tools', 'Users & permissions', 'Processes', 'Shell scripting', 'Running a server', 'Networking & SSH'];
  const C = (t, b, demo, x = {}) => ({ k: 'concept', t, b, demo: demo ? [].concat(demo) : [], ...x });
  const G = (t, b, demo, x = {}) => ({ k: 'change', t, b, demo: demo ? [].concat(demo) : [], ...x });
  const T = (t, b, goal, hint, sol, chk, x = {}) => ({ k: 'try', t, b, goal, hint, sol, chk, ...x });
  const Q = (t, b, q, opts, ans, why, x = {}) => ({ k: 'try', t, b, goal: 'Answer the question below.', hint: x.hint || 'Read the explanation above again.', tool: { q, opts, ans, why }, ...x });
  const L = (c, t, src, steps) => ({ c, t, src: src.map(k => SRC[k]), steps });
  const p = s => `<p>${s}</p>`;
  const OUT = { out: true };

  const LESSONS = [
    /* ---------- 1. First steps ---------- */
    L(0, 'Meet the terminal', ['intro', 'simple'], [
      C('The shell is listening', p('A <b>terminal</b> is the window; the <b>shell</b> is the program inside it that reads what you type and runs it. On most Linux systems that shell is <b>Bash</b>, the GNU Bourne-Again Shell.') + p('The text before the cursor is the <b>prompt</b>: <code>learner@web01:~$</code> means user <code>learner</code>, on the computer <code>web01</code>, in the folder <code>~</code> (your home). The <code>$</code> says you are an ordinary user; root\'s prompt usually ends in <code>#</code>.') + p('This page runs a simulated Ubuntu server, so you can experiment without breaking anything. The terminal on the canvas shows what happened.'), ['whoami', 'hostname']),
      T('Run your first command', p('Type a command next to the prompt in the side panel and press <b>Enter</b>. <code>pwd</code> means <i>print working directory</i>: it shows the folder you are in right now.'), 'Print the folder you are in.', 'The command is three letters: p, w, d.', 'pwd', OUT),
      T('Ask the computer about itself', p('<code>uname</code> prints facts about the running system. With <code>-r</code> it prints the kernel release, the version of Linux itself.'), 'Print the kernel release.', 'uname with the -r option.', 'uname -r', OUT)
    ]),
    L(0, 'Commands, options and arguments', ['simple', 'ls', 'lsinv'], [
      C('The shape of a command', p('A simple command is a list of words. The first word is the <b>command</b>; the rest are <b>arguments</b>. Arguments that start with <code>-</code> are usually <b>options</b> that change how the command behaves.') + p('<code>ls</code> lists a folder. <code>ls -l</code> uses the <i>long</i> format. <code>ls -l projects</code> lists the folder <code>projects</code> in long format.'), ['ls', 'ls -l projects']),
      C('Short options can be combined', p('Single-letter options can be written together: <code>ls -l -a</code> and <code>ls -la</code> mean the same thing. <code>-a</code> shows <b>all</b> entries, including hidden ones whose names start with a dot, like <code>.bashrc</code>. <code>-h</code> with <code>-l</code> prints sizes like <code>4.0K</code> instead of bytes.'), ['ls -a']),
      T('List everything, in detail', p('Show every entry in your home folder, hidden ones included, in the long format.'), 'List all files in your home folder (including hidden ones) in long format.', 'Combine -l and -a: ls -la', 'ls -la', OUT)
    ]),
    L(0, 'Getting help', ['man', 'manpages'], [
      C('Read the manual', p('Almost every command has a manual page. <code>man ls</code> opens the page for <code>ls</code>; in a real terminal it opens in a pager, where you scroll with the arrow keys and press <b>q</b> to quit. Many commands also print a short summary with <code>--help</code>.') + p('Manual pages are grouped into numbered <b>sections</b>. Section 1 is user commands, 5 is file formats (like <code>/etc/passwd</code>), and 8 is system administration commands. <code>man 5 passwd</code> asks for the file format rather than the <code>passwd</code> command.'), ['man ls']),
      Q('Which section?', p('You want the manual for the format of the <code>crontab</code> <i>file</i>, not the <code>crontab</code> command.'), 'Which command shows it?', ['man 1 crontab', 'man 5 crontab', 'man 8 crontab', 'crontab --help'], 1, 'Section 5 is file formats and conventions, so man 5 crontab describes the schedule format.')
    ]),
    L(0, 'Moving around', ['cd', 'tilde', 'path'], [
      C('Absolute and relative paths', p('An <b>absolute path</b> starts at the root, <code>/</code>, like <code>/var/log</code>. A <b>relative path</b> starts from where you are: from <code>/home/learner</code>, the path <code>projects/website</code> means <code>/home/learner/projects/website</code>.') + p('<code>.</code> is the current folder and <code>..</code> is its parent. <code>~</code> is your home folder.'), ['pwd', 'cd projects/website', 'pwd', 'cd ../..', 'pwd']),
      C('cd tricks', p('<code>cd</code> on its own takes you home. <code>cd -</code> jumps back to the previous folder. The filesystem view on the canvas highlights where you are.'), ['cd /etc', 'cd -', 'cd']),
      T('Go to the logs', p('System logs live in <code>/var/log</code>.'), 'Change into the folder /var/log.', 'cd followed by the absolute path.', 'cd /var/log', { cwd: true }),
      T('Climb up one level', p('From <code>/home/learner/projects/website</code>, go up to <code>projects</code> with a relative path.'), 'Move to the parent folder of where you are.', 'The parent folder is written as two dots.', 'cd ..', { cwd: true }, { setup: ['cd projects/website'] })
    ]),
    /* ---------- 2. Files & folders ---------- */
    L(1, 'Look inside files', ['cat', 'head', 'tail', 'less'], [
      C('cat, head and tail', p('<code>cat file</code> prints a whole file. For long files use <code>head</code> (the first 10 lines) or <code>tail</code> (the last 10); <code>-n 3</code> changes the count. <code>less file</code> opens a scrollable viewer in a real terminal.') + p('<code>tail -f</code> keeps the file open and prints new lines as they are written, which is how people watch a log live.'), ['cat notes.txt', 'head -n 2 logs/app.log']),
      T('The end of the log', p('<code>logs/app.log</code> is an application log. The newest lines are at the bottom.'), 'Show the last 3 lines of logs/app.log.', 'tail with -n 3', 'tail -n 3 logs/app.log', OUT),
      T('Number the lines', p('<code>cat -n</code> numbers each line of its output.'), 'Print todo.txt with line numbers.', 'cat -n todo.txt', 'cat -n todo.txt', OUT)
    ]),
    L(1, 'Create files and folders', ['touch', 'mkdir'], [
      C('touch and mkdir', p('<code>touch name</code> creates an empty file (or updates the time stamp of one that exists). <code>mkdir name</code> makes a folder.') + p('<code>mkdir</code> fails if the parent folder does not exist. <code>mkdir -p a/b/c</code> creates every missing folder on the way, and does not complain if they already exist.'), ['mkdir reports', 'touch reports/monday.txt', 'ls reports']),
      G('Missing parents', p('Without <code>-p</code>, a deep path fails because <code>blog</code> does not exist yet.'), ['mkdir projects/blog/posts']),
      T('Make a nested folder', p('Create the folder <code>posts</code> inside a new <code>blog</code> folder inside <code>projects</code>, in one command.'), 'Create projects/blog/posts, including any missing parents.', 'mkdir -p projects/blog/posts', 'mkdir -p projects/blog/posts', { fs: ['projects/blog', 'projects/blog/posts'] }),
      T('An empty file', p('Now create an empty file <code>first.md</code> inside it.'), 'Create the empty file projects/blog/posts/first.md.', 'touch with the path', 'touch projects/blog/posts/first.md', { fs: ['projects/blog/posts/first.md'] }, { setup: ['mkdir -p projects/blog/posts'] })
    ]),
    L(1, 'Copy, move and rename', ['cp', 'mv'], [
      C('cp and mv', p('<code>cp source dest</code> copies a file. To copy a folder and everything in it, add <code>-r</code> (recursive).') + p('<code>mv source dest</code> moves a file or folder. Renaming is just moving to a new name in the same folder. If <code>dest</code> is an existing folder, the item goes inside it.') + p('Both commands silently overwrite an existing destination file; <code>-i</code> asks first.'), ['cp notes.txt notes-copy.txt', 'mv notes-copy.txt projects/', 'ls projects']),
      T('Rename a file', p('Rename <code>todo.txt</code> to <code>tasks.txt</code>.'), 'Rename todo.txt to tasks.txt.', 'mv old-name new-name', 'mv todo.txt tasks.txt', { fs: ['todo.txt', 'tasks.txt'] }),
      T('Back up a folder', p('Make a full copy of <code>projects/website</code> called <code>projects/website-backup</code>.'), 'Copy the folder projects/website, with its files, to projects/website-backup.', 'Folders need cp -r', 'cp -r projects/website projects/website-backup', { fs: ['projects/website-backup', 'projects/website-backup/index.html', 'projects/website-backup/style.css'], deep: true })
    ]),
    L(1, 'Delete safely', ['rm', 'rmdir'], [
      C('rm, rm -r and rmdir', p('<code>rm file</code> deletes a file. <code>rmdir dir</code> deletes an <i>empty</i> folder. <code>rm -r dir</code> deletes a folder and everything inside it.') + p('<code>-i</code> asks before each removal and <code>-v</code> prints what was removed.'), ['touch junk.txt', 'rm -v junk.txt']),
      G('There is no trash can', p('On the command line, <code>rm</code> does not move files to a trash folder: they are gone. Be careful with <code>rm -rf</code> (recursive and force, which never asks). GNU <code>rm</code> refuses to work recursively on <code>/</code> by default.') + p('Here <code>rmdir</code> refuses because the folder is not empty.'), ['rmdir projects']),
      T('Remove a file', p('<code>logs/old.log</code> is not needed.'), 'Delete logs/old.log.', 'rm and the path', 'rm logs/old.log', { fs: ['logs/old.log', 'logs/app.log'] })
    ]),
    L(1, 'Wildcards', ['glob', 'pattern'], [
      C('Let the shell find names', p('Wildcards (also called <b>globs</b>) match file names: <code>*</code> matches any text, <code>?</code> matches one character, and <code>[abc]</code> matches one of the listed characters.') + p('The <b>shell</b> expands them before the command runs. <code>echo *.txt</code> shows exactly which names the command receives. If nothing matches, Bash passes the pattern unchanged.'), ['echo *.txt', 'ls projects/website/*.tmp']),
      T('Clean up temporary files', p('The website folder has two leftover files ending in <code>.tmp</code>. Remove both with one wildcard.'), 'Delete every .tmp file in projects/website with one command.', 'rm projects/website/*.tmp', 'rm projects/website/*.tmp', { fs: ['projects/website/draft.tmp', 'projects/website/notes.tmp', 'projects/website/index.html'], use: /\*/, useMsg: 'Use a wildcard (*) so one pattern matches both files.' }),
      Q('What does ? match?', '', 'Which files does ls file?.txt list?', ['file1.txt and file22.txt', 'file1.txt and fileA.txt, but not file22.txt', 'Only a file literally named file?.txt', 'Every .txt file'], 1, '? matches exactly one character, so file22.txt (two characters) does not match.')
    ]),
    L(1, 'Links', ['ln', 'symlink'], [
      C('Symbolic links', p('A <b>symbolic link</b> (symlink) is a small file that points to another path, like a shortcut. <code>ln -s TARGET LINK_NAME</code> creates one. In <code>ls -l</code> it shows as <code>l</code> with an arrow to its target.') + p('If the target is removed, the link is left <i>dangling</i>. Without <code>-s</code>, <code>ln</code> makes a <b>hard link</b>: another name for the same file data.'), ['ls -l /var/log/nginx']),
      T('A shortcut to the web log', p('Make a link called <code>weblog</code> in your home folder that points to <code>/var/log/nginx/access.log</code>.'), 'Create the symbolic link weblog pointing to /var/log/nginx/access.log.', 'ln -s TARGET LINK_NAME: the target comes first.', 'ln -s /var/log/nginx/access.log weblog', { fs: ['weblog'] })
    ]),
    /* ---------- 3. The filesystem ---------- */
    L(2, 'The directory tree', ['fhs', 'hier'], [
      C('One tree, starting at /', p('Linux has a single tree that starts at <code>/</code> (root). Disks and devices are attached (<i>mounted</i>) at folders inside it, not given drive letters.') + p('The <b>Filesystem Hierarchy Standard</b> says what goes where: <code>/etc</code> host-specific configuration, <code>/home</code> users\' home folders, <code>/root</code> the root user\'s home, <code>/var</code> variable data such as <code>/var/log</code>, <code>/tmp</code> temporary files, <code>/usr/bin</code> most user commands, <code>/opt</code> add-on software, <code>/dev</code> device files, and <code>/proc</code> a virtual filesystem with information about processes and the kernel.'), ['ls /', 'ls /etc']),
      Q('Where does it live?', '', 'Where would you expect to find the configuration file of the web server nginx?', ['/usr/bin/nginx', '/var/log/nginx', '/etc/nginx/nginx.conf', '/home/learner/nginx'], 2, '/etc holds host-specific configuration files. /var/log holds the logs and /usr/bin the programs.'),
      T('Read a config file', p('<code>/etc/os-release</code> describes the installed distribution.'), 'Print /etc/os-release.', 'cat the file', 'cat /etc/os-release', OUT)
    ]),
    L(2, 'Types and details', ['stat', 'inode', 'ls'], [
      C('Reading ls -l', p('Each line of <code>ls -l</code> starts with the file type and permissions. The first character is the type: <code>-</code> a regular file, <code>d</code> a directory, <code>l</code> a symbolic link. Then come the link count, owner, group, size, modification time and name.') + p('<code>stat</code> shows the same details more verbosely, including the permissions as a number.'), ['ls -l', 'stat notes.txt']),
      Q('Spot the type', '', 'What is this? lrwxrwxrwx 1 root root 7 Apr 22 bin -> usr/bin', ['A regular file', 'A directory', 'A symbolic link to usr/bin', 'A device'], 2, 'The leading l marks a symbolic link, and the arrow shows its target. On Ubuntu, /bin is such a link to /usr/bin.')
    ]),
    L(2, 'Finding files', ['find', 'findman'], [
      C('find walks the tree', p('<code>find PATH TESTS</code> looks through a folder and everything below it. Common tests: <code>-name "*.log"</code> (quote the pattern so the shell does not expand it first), <code>-type f</code> files or <code>-type d</code> folders, <code>-size +1M</code> larger than 1 MiB, <code>-user dana</code> owned by dana.') + p('Tests are combined with AND. <code>-exec cmd {} \\;</code> runs a command for each match.'), ['find projects -type f', 'find . -name "*.txt"']),
      T('Find the logs', p('Starting from your home folder (<code>.</code>), find every file whose name ends in <code>.log</code>.'), 'Find all files named *.log under your home folder.', 'find . -name "*.log"', 'find . -name "*.log"', OUT),
      T('Only folders', p('List every <i>directory</i> inside <code>projects</code>, including <code>projects</code> itself.'), 'Find the directories under projects.', 'Use -type d', 'find projects -type d', OUT)
    ]),
    L(2, 'Disk space', ['df', 'du'], [
      C('df and du', p('<code>df -h</code> shows free space for each mounted filesystem, in human-readable units. <code>du</code> measures how much space files and folders use; <code>du -sh folder</code> prints one summarised total.') + p('A full disk is a classic cause of failing servers. Here <code>/</code> is 82% used.'), ['df -h']),
      T('How big is projects?', '', 'Print one human-readable total for the projects folder.', 'du with -s (summary) and -h (human)', 'du -sh projects', OUT)
    ]),
    /* ---------- 4. Text power tools ---------- */
    L(3, 'Redirection', ['redir'], [
      C('Send output to a file', p('Every command has three standard streams: input (0), output (1) and errors (2). <code>&gt; file</code> sends output to a file, replacing what was there. <code>&gt;&gt; file</code> appends instead. <code>&lt; file</code> feeds a file in as input.') + p('Errors go to their own stream: <code>2&gt; errors.txt</code> captures them, <code>2&gt;&amp;1</code> merges them into the output, and <code>/dev/null</code> throws output away.'), ['echo "first line" > log.txt', 'echo "second line" >> log.txt', 'cat log.txt']),
      G('> replaces, >> appends', p('One <code>&gt;</code> where you meant <code>&gt;&gt;</code> wipes the file. Here the second command replaces the whole file.'), ['echo one > keep.txt', 'echo two > keep.txt', 'cat keep.txt']),
      T('Save a listing', p('Save the output of <code>ls projects</code> into a file <code>listing.txt</code>.'), 'Write the output of ls projects to listing.txt.', 'ls projects > listing.txt', 'ls projects > listing.txt', { fs: ['listing.txt'] }),
      T('Hide the errors', p('<code>find /</code> prints many "Permission denied" errors for folders you cannot read. Send the errors to <code>/dev/null</code> so only the results are left.'), 'Find every file named *.conf under /, with the error messages discarded.', 'Add 2>/dev/null to the end.', 'find / -name "*.conf" 2>/dev/null', { out: true, use: /2>\s*\/dev\/null/ })
    ]),
    L(3, 'Pipes', ['pipes'], [
      C('Connect commands', p('A pipe <code>|</code> sends the output of one command into the input of the next: <code>cmd1 | cmd2</code>. Small tools that each do one job combine into powerful one-liners.') + p('The <b>pipeline</b> zone on the canvas shows what flows out of each stage.'), ['cat todo.txt | wc -l']),
      T('Count the errors', p('<code>grep ERROR logs/app.log</code> prints the error lines; <code>wc -l</code> counts lines.'), 'Count how many lines of logs/app.log contain ERROR, using a pipe.', 'grep ERROR logs/app.log | wc -l', 'grep ERROR logs/app.log | wc -l', { out: true, use: /\|/, useMsg: 'Connect two commands with a pipe (|).' }),
      T('First two lines of a sorted list', '', 'Print the first 2 lines of todo.txt in alphabetical order.', 'sort todo.txt | head -n 2', 'sort todo.txt | head -n 2', { out: true, use: /\|/ })
    ]),
    L(3, 'Search with grep', ['grep'], [
      C('grep finds lines', p('<code>grep PATTERN file</code> prints the lines that match. Useful options: <code>-i</code> ignore case, <code>-n</code> show line numbers, <code>-c</code> count matching lines, <code>-v</code> invert (non-matching lines), <code>-r</code> search folders recursively, <code>-w</code> whole words, and <code>-E</code> extended regular expressions such as <code>ERROR|WARN</code>.'), ['grep WARN logs/app.log', 'grep -c INFO logs/app.log']),
      T('Payments, any case', p('Find the lines mentioning "payment" in the app log, ignoring case, with their line numbers.'), 'Show the lines of logs/app.log that contain "payment" (any case), with line numbers.', 'grep -in payment logs/app.log', 'grep -in payment logs/app.log', OUT),
      T('Two patterns at once', '', 'Show every ERROR or WARN line of logs/app.log in one grep.', 'grep -E "ERROR|WARN" logs/app.log', 'grep -E "ERROR|WARN" logs/app.log', OUT),
      T('Search a whole folder', '', 'Find which files under projects contain the text "Hello", printing only the file names.', '-r searches recursively and -l lists only names.', 'grep -rl Hello projects', OUT)
    ]),
    L(3, 'Sort and count', ['sort', 'uniq'], [
      C('sort and uniq', p('<code>sort</code> orders lines. <code>-n</code> sorts numerically, <code>-r</code> reverses, <code>-t,</code> sets the field separator and <code>-k3</code> sorts by field 3.') + p('<code>uniq</code> removes <i>adjacent</i> duplicate lines, so you almost always <code>sort</code> first. <code>uniq -c</code> prefixes each line with how many times it appeared.'), ['cut -d, -f1 data/sales.csv']),
      G('uniq needs sorted input', p('Unsorted, uniq only merges neighbours: North appears several times.'), ['cut -d, -f1 data/sales.csv | uniq']),
      T('Count rows per region', p('<code>data/sales.csv</code> has a header line. <code>tail -n +2</code> prints from line 2 onward, which skips it.'), 'Count how many sales rows each region has: cut the region column, skip the header, sort, then uniq -c.', 'cut -d, -f1 data/sales.csv | tail -n +2 | sort | uniq -c', 'cut -d, -f1 data/sales.csv | tail -n +2 | sort | uniq -c', OUT),
      T('Biggest orders first', '', 'Sort data/sales.csv by the units column (field 3) numerically, largest first.', 'sort -t, -k3 -nr data/sales.csv', 'sort -t, -k3 -nr data/sales.csv', OUT)
    ]),
    L(3, 'Columns and counts', ['cut', 'wc', 'tr'], [
      C('cut, wc and tr', p('<code>cut -d, -f2</code> keeps field 2 of each line, splitting on commas; <code>-f1,3</code> keeps several fields.') + p('<code>wc</code> counts lines, words and bytes; <code>-l</code> just lines. <code>tr</code> translates characters: <code>tr a-z A-Z</code> upper-cases text.'), ['wc notes.txt', 'echo hello | tr a-z A-Z']),
      T('The product column', '', 'Print the product column (field 2) of data/sales.csv.', 'cut -d, -f2 data/sales.csv', 'cut -d, -f2 data/sales.csv', OUT),
      T('Shout it', '', 'Print todo.txt in capital letters.', 'cat todo.txt | tr a-z A-Z', 'tr a-z A-Z < todo.txt', OUT)
    ]),
    L(3, 'Edit streams with sed', ['sed'], [
      C('Search and replace', p('<code>sed</code> is a stream editor. <code>sed \'s/old/new/\' file</code> replaces the first match on each line; add <code>g</code> to replace every match on the line. Other handy commands: <code>sed -n \'2,4p\'</code> prints lines 2 to 4, and <code>sed \'/^#/d\'</code> deletes lines starting with #.') + p('By default sed prints the result and leaves the file alone. <code>-i</code> edits the file in place.'), ["sed 's/notes/NOTES/' notes.txt"]),
      T('Rename the log level', '', 'Print logs/app.log with every "ERROR" replaced by "FAIL".', "sed 's/ERROR/FAIL/' logs/app.log", "sed 's/ERROR/FAIL/' logs/app.log", OUT),
      T('Edit in place', p('Fix the typo for good: in <code>notes.txt</code>, change "manuals" to "manual pages" in the file itself.'), 'Use sed -i to change "manuals" to "manual pages" inside notes.txt.', "sed -i 's/manuals/manual pages/' notes.txt", "sed -i 's/manuals/manual pages/' notes.txt", { fs: ['notes.txt'] })
    ]),
    L(3, 'Crunch numbers with awk', ['awk'], [
      C('awk sees fields', p('<code>awk</code> runs a little program for each line. It splits lines into fields <code>$1</code>, <code>$2</code>… (on spaces, or on the character given with <code>-F</code>). <code>NR</code> is the line number and <code>NF</code> the number of fields. <code>END { … }</code> runs once after the last line.'), ["awk -F, '{print $1, $3}' data/sales.csv"]),
      T('Total revenue', p('Revenue for a row is units × price, fields 3 and 4. Skip the header with <code>NR&gt;1</code>.'), 'Use awk to print the total revenue (sum of units × price) of data/sales.csv.', "awk -F, 'NR>1 {sum += $3 * $4} END {print sum}' data/sales.csv", "awk -F, 'NR>1 {sum += $3 * $4} END {print sum}' data/sales.csv", OUT),
      T('Big orders', '', 'Print the region and product of every row of data/sales.csv with more than 3 units (skip the header line).', "awk -F, 'NR>1 && $3 > 3 {print $1, $2}' data/sales.csv", "awk -F, 'NR>1 && $3 > 3 {print $1, $2}' data/sales.csv", OUT)
    ]),
    L(3, 'Project: who hits the server?', ['awk', 'sort', 'uniq', 'pipes'], [
      C('An access log', p('Each line of the nginx access log starts with the client\'s IP address. Answering "which addresses send the most requests?" is a classic pipeline: take field 1, sort, count, sort by count, keep the top.'), ['head -n 3 /var/log/nginx/access.log']),
      T('Top three visitors', '', 'Print the 3 IP addresses with the most requests in /var/log/nginx/access.log, with their counts, busiest first.', "awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -n 3", "awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -n 3", OUT),
      T('Count the 404s', p('In the default log format, field 9 is the HTTP status code.'), 'Count how many requests in the access log got the status 404.', "awk '$9 == 404' /var/log/nginx/access.log | wc -l", "awk '$9 == 404' /var/log/nginx/access.log | wc -l", OUT)
    ]),
    /* ---------- 5. Users & permissions ---------- */
    L(4, 'Users and groups', ['id', 'passwd', 'cred'], [
      C('Who are you?', p('Every process runs as a <b>user</b>, identified by a number (the UID), and belongs to one or more <b>groups</b>. <code>id</code> shows yours. User 0 is <code>root</code>, the administrator.') + p('Accounts are listed in <code>/etc/passwd</code>, one per line with seven colon-separated fields: name, password placeholder (<code>x</code>), UID, GID, comment, home folder and login shell. The password hashes are kept in <code>/etc/shadow</code>, which only root can read.'), ['id', 'cat /etc/passwd']),
      T('Your groups', '', 'Print the groups you belong to.', 'groups', 'groups', OUT),
      Q('Read a passwd line', p('<code>dana:x:1001:1001:Dana Silva:/home/dana:/bin/bash</code>'), 'What is Dana\'s home folder and shell?', ['/bin/bash and /home/dana', '/home/dana and /bin/bash', '1001 and 1001', 'Dana Silva and x'], 1, 'Field 6 is the home folder and field 7 is the login shell.')
    ]),
    L(4, 'Reading permissions', ['modes', 'inode'], [
      C('r, w and x for three classes', p('After the type character, <code>ls -l</code> shows nine permission letters in three groups: the <b>owner</b> (user), the <b>group</b>, and <b>others</b>. Each group is <code>r</code> read, <code>w</code> write, <code>x</code> execute, or <code>-</code> when missing.') + p('For a <b>folder</b>: <code>r</code> lets you list names, <code>w</code> lets you create, delete and rename entries in it, and <code>x</code> lets you enter it and reach the files inside.'), ['ls -l scripts', 'ls -ld /root']),
      Q('Decode it', p('<code>-rwxr-x--- 1 learner dev 106 backup.sh</code>'), 'What can members of the group dev do with backup.sh?', ['Read, write and run it', 'Read and run it, but not change it', 'Only read it', 'Nothing'], 1, 'The middle triple r-x belongs to the group: read and execute, no write. Others (---) get nothing.'),
      G('Permission denied', p('<code>/root</code> is <code>drwx------</code>: only root may enter or list it.'), ['ls /root'])
    ]),
    L(4, 'Changing permissions', ['chmod', 'symb', 'numeric'], [
      C('chmod, two ways', p('<b>Symbolic</b>: <code>u</code>/<code>g</code>/<code>o</code>/<code>a</code> (user, group, others, all), then <code>+</code>, <code>-</code> or <code>=</code>, then letters. <code>chmod u+x file</code> adds execute for the owner; <code>chmod go-w file</code> removes write from group and others.') + p('<b>Numeric</b>: r = 4, w = 2, x = 1, added up per class. <code>chmod 750</code> is rwx (7) for the owner, r-x (5) for the group, --- (0) for others. <code>644</code> (rw-r--r--) is typical for files and <code>755</code> for programs and folders.'), ['ls -l scripts/hello.sh', 'scripts/hello.sh']),
      T('Make the script runnable', p('<code>scripts/hello.sh</code> cannot run because nobody has execute permission. Give it execute permission, then run it with <code>./scripts/hello.sh</code>.'), 'Add execute permission to scripts/hello.sh and run it.', 'chmod +x scripts/hello.sh, then ./scripts/hello.sh', ['chmod +x scripts/hello.sh', './scripts/hello.sh'], { has: 'Hello from a script!', hasMsg: 'Now run the script: ./scripts/hello.sh', fn: s => (s.lookup('/home/learner/scripts/hello.sh').mode & 0o100) ? null : 'The owner still cannot execute scripts/hello.sh.' }),
      T('Private notes', p('Make <code>notes.txt</code> readable and writable by you, and nobody else.'), 'Set notes.txt to rw------- using a number.', 'Owner rw = 4 + 2 = 6; group and others 0.', 'chmod 600 notes.txt', { fs: ['notes.txt'] })
    ]),
    L(4, 'Root and sudo', ['sudo', 'shadow'], [
      C('Borrowing root\'s power', p('<b>root</b> can read and change anything. Rather than logging in as root, administrators run single commands with <code>sudo</code>, which checks that you are allowed (on Ubuntu, members of the <code>sudo</code> group are) and runs the command as root.') + p('Only what follows <code>sudo</code> runs as root. In <code>sudo cmd &gt; file</code>, the redirection is done by your own shell, as you.'), ['cat /etc/shadow', 'sudo head -n 1 /etc/shadow']),
      T('Read a protected file', p('<code>/var/log/auth.log</code> records logins, and only root can read it.'), 'Print the lines of /var/log/auth.log that contain "Failed".', 'sudo grep Failed /var/log/auth.log', 'sudo grep Failed /var/log/auth.log', OUT),
      G('Use it sparingly', p('A mistake made with sudo can damage the whole system: <code>sudo rm -r</code> on the wrong path cannot be undone. Use it only for the command that needs it.'), [])
    ]),
    L(4, 'Ownership', ['chown'], [
      C('chown', p('<code>chown user:group path</code> changes who owns a file; <code>-R</code> applies it to a whole folder. Only root can give files away, so it usually runs with sudo.') + p('Web servers such as nginx run as the <code>www-data</code> user on Debian and Ubuntu, so web content often belongs to it.'), ['ls -l /var/www/html']),
      T('Hand the site to the web server', '', 'Make www-data the owner and group of /var/www/html and everything in it.', 'sudo chown -R www-data:www-data /var/www/html', 'sudo chown -R www-data:www-data /var/www/html', { fs: ['/var/www/html', '/var/www/html/index.html'] })
    ]),
    L(4, 'The sticky bit', ['sticky', 'chmod'], [
      C('Why /tmp is safe to share', p('<code>/tmp</code> is writable by everyone (<code>drwxrwxrwt</code>). The final <code>t</code> is the <b>sticky bit</b>: in such a folder, a file can only be deleted or renamed by its owner, the folder\'s owner, or root.') + p('Numerically the sticky bit is 1000, so <code>/tmp</code> is mode 1777.'), ['ls -ld /tmp', 'ls -l /tmp']),
      G('Not yours to delete', p('<code>session.lock</code> belongs to dana, so learner cannot remove it even though everyone can write to <code>/tmp</code>.'), ['rm /tmp/session.lock']),
      Q('Check yourself', '', 'In a folder with mode 1777, who can delete a file owned by dana?', ['Anyone, because the folder is writable by all', 'Only dana, the folder\'s owner, or root', 'Only root', 'Nobody'], 1, 'The sticky bit limits deleting and renaming to the file\'s owner, the folder\'s owner and root.')
    ]),
    /* ---------- 6. Processes ---------- */
    L(5, 'Seeing processes', ['ps', 'top', 'pgrep'], [
      C('ps and top', p('A <b>process</b> is a running program, with a process ID (PID). <code>ps</code> lists yours; <code>ps aux</code> lists every process with its user, CPU and memory use. <code>top</code> shows a live view sorted by CPU (press q to quit).') + p('<code>pgrep name</code> prints the PIDs of processes whose name matches.'), ['ps aux']),
      T('Find the busy process', p('Something is using 97% of the CPU.'), 'Print the PID of the python3 process.', 'pgrep python3', 'pgrep python3', OUT)
    ]),
    L(5, 'Signals and kill', ['kill', 'signal'], [
      C('Asking a process to stop', p('<code>kill PID</code> sends a <b>signal</b>. By default it is <code>SIGTERM</code> (15), a polite request that lets the program clean up. <code>kill -9 PID</code> sends <code>SIGKILL</code>, which cannot be caught or ignored: use it only when TERM does not work.') + p('You may signal only your own processes, unless you are root.'), ['kill 412']),
      T('Stop the runaway', '', 'Stop the python3 process (PID 2301) with the default signal.', 'kill 2301', 'kill 2301', { gone: 2301 }),
      Q('Which signal?', '', 'Which signal can a program not catch, block or ignore?', ['SIGTERM (15)', 'SIGINT (2), sent by Ctrl+C', 'SIGKILL (9)', 'SIGHUP (1)'], 2, 'SIGKILL (and SIGSTOP) cannot be caught, blocked or ignored, so the program gets no chance to clean up.')
    ]),
    L(5, 'Exit status and chaining', ['exit', 'lists'], [
      C('Success is zero', p('Every command finishes with an <b>exit status</b>: 0 means success, anything else is a failure. <code>$?</code> holds the status of the last command. Bash uses 127 for "command not found" and 126 for "found but not executable".') + p('<code>a &amp;&amp; b</code> runs b only if a succeeded; <code>a || b</code> runs b only if a failed; <code>a ; b</code> runs both regardless.'), ['ls nothing-here', 'echo $?', 'ls notes.txt && echo found']),
      T('Only if it worked', '', 'Create the folder reports and, only if that succeeds, print "created".', 'mkdir reports && echo created', 'mkdir reports && echo created', { fs: ['reports'], has: 'created', use: /&&/, useMsg: 'Chain the two commands with &&.' }),
      T('A fallback', '', 'Try to cd into a folder named missing, and if that fails print "no such folder".', 'cd missing || echo "no such folder"', 'cd missing || echo "no such folder"', { has: 'no such folder', use: /\|\|/, useMsg: 'Use || so the echo only runs when cd fails.' })
    ]),
    /* ---------- 7. Shell scripting ---------- */
    L(6, 'Variables and quoting', ['params', 'quoting', 'cmdsub', 'arith'], [
      C('Variables', p('<code>NAME=value</code> sets a shell variable (no spaces around <code>=</code>), and <code>$NAME</code> uses it.') + p('Quotes matter. Inside <b>double quotes</b> variables are expanded: <code>"Hi $NAME"</code>. Inside <b>single quotes</b> nothing is: <code>\'Hi $NAME\'</code> prints the dollar sign literally.') + p('<code>$(command)</code> inserts the output of a command, and <code>$((2 + 3))</code> does integer arithmetic.'), ['CITY=Lisbon', 'echo "I live in $CITY"', "echo 'I live in $CITY'", 'echo "Today is $(date)"']),
      T('Greet with a variable', '', 'Set a variable NAME to Linux, then use it to print: Hello, Linux', 'NAME=Linux, then echo "Hello, $NAME"', ['NAME=Linux', 'echo "Hello, $NAME"'], { has: /^Hello, Linux$/m, use: /\$\{?NAME/, useMsg: 'Print the greeting with $NAME rather than typing Linux.' }),
      T('Let the shell count', '', 'Print how many files are in your logs folder using command substitution: There are N logs', 'echo "There are $(ls logs | wc -l) logs"', 'echo "There are $(ls logs | wc -l) logs"', { out: true, use: /\$\(/ })
    ]),
    L(6, 'The environment and PATH', ['env', 'environ'], [
      C('Environment variables', p('<b>Environment variables</b> are passed to every program you start. <code>env</code> lists them. <code>HOME</code> is your home folder, <code>USER</code> your name, and <code>PATH</code> a colon-separated list of folders the shell searches for commands.') + p('A plain variable stays in the shell; <code>export NAME=value</code> puts it in the environment of programs started afterwards. <code>which cmd</code> shows where a command is found.'), ['echo $PATH', 'which ls']),
      T('Export a setting', '', 'Export a variable APP_ENV with the value production, then show it with printenv APP_ENV.', 'export APP_ENV=production; printenv APP_ENV', ['export APP_ENV=production', 'printenv APP_ENV'], { has: /^production$/m, fn: s => s.env.APP_ENV === 'production' ? null : 'APP_ENV is not in the environment yet: use export.' }),
      Q('Command not found', p('You installed a tool into <code>/opt/tool/bin</code>, but typing its name says <i>command not found</i>.'), 'Why?', ['The file has the wrong owner', '/opt/tool/bin is not in PATH', 'Commands must be in /home', 'The shell needs a reboot'], 1, 'The shell only searches the folders listed in PATH. Add it (export PATH="$PATH:/opt/tool/bin") or run it by its full path.')
    ]),
    L(6, 'Your first script', ['scripts'], [
      C('A file of commands', p('A <b>script</b> is a text file of commands. The first line, the <b>shebang</b> <code>#!/bin/bash</code>, says which interpreter runs it. Make it executable with <code>chmod +x</code>, then run it by path: <code>./script.sh</code>. (Typing just <code>script.sh</code> would search PATH, which does not include the current folder.)') + p('<code>bash script.sh</code> also runs it, without needing execute permission.'), ['cat scripts/backup.sh', './scripts/backup.sh']),
      T('Write and run a script', p('This terminal has no editor, so build the file with <code>echo</code> and redirection. Use <b>single quotes</b> around <code>#!/bin/bash</code>; in an interactive Bash, <code>!</code> inside double quotes can trigger history expansion.'), 'Create scripts/hi.sh that starts with #!/bin/bash and prints "Hi there", make it executable, and run it.', "echo '#!/bin/bash' > scripts/hi.sh; echo 'echo \"Hi there\"' >> scripts/hi.sh; chmod +x scripts/hi.sh; ./scripts/hi.sh", ["echo '#!/bin/bash' > scripts/hi.sh", "echo 'echo \"Hi there\"' >> scripts/hi.sh", 'chmod +x scripts/hi.sh', './scripts/hi.sh'], { fn: (s, runs) => { const n = s.lookup('/home/learner/scripts/hi.sh'); if (!n) return 'scripts/hi.sh does not exist yet.'; if (!n.data.startsWith('#!/bin/bash')) return 'The first line of scripts/hi.sh should be #!/bin/bash.'; if (!(n.mode & 0o100)) return 'scripts/hi.sh is not executable yet.'; if (!runs.some(r => /hi\.sh/.test(r.cmd) && /Hi there/.test(r.out))) return 'Now run it: ./scripts/hi.sh'; return null; } })
    ]),
    L(6, 'Arguments and if', ['posparams', 'cond', 'condexp'], [
      C('Inputs to a script', p('Inside a script, <code>$1</code>, <code>$2</code>… are its arguments, <code>$#</code> is how many there are and <code>$@</code> is all of them.') + p('<code>if [ test ]; then … elif …; else … fi</code> chooses what to run. <code>[</code> is the <code>test</code> command: <code>-f path</code> is a file, <code>-d path</code> a folder, <code>-z "$x"</code> an empty string, <code>"$a" = "$b"</code> equal strings, <code>-gt</code>, <code>-lt</code> and <code>-eq</code> compare numbers. The spaces inside the brackets are required.'), ['cat scripts/greet.sh', './scripts/greet.sh', './scripts/greet.sh Ana'], { files: [['scripts/greet.sh', '#!/bin/bash\nif [ -z "$1" ]; then\n  echo "Usage: greet.sh NAME"\n  exit 1\nfi\necho "Hello, $1!"\n', 0o755]] }),
      T('Pass an argument', '', 'Run scripts/greet.sh with your own name as the argument.', './scripts/greet.sh Sam', './scripts/greet.sh Sam', { has: /^Hello, \S+!$/m, hasMsg: 'Run the script with a name after it, like ./scripts/greet.sh Sam' }, { files: [['scripts/greet.sh', '#!/bin/bash\nif [ -z "$1" ]; then\n  echo "Usage: greet.sh NAME"\n  exit 1\nfi\necho "Hello, $1!"\n', 0o755]] }),
      T('Test on the command line', p('<code>if</code> works at the prompt too, on one line with semicolons.'), 'Write an if that prints "big log" when logs/app.log exists as a file, otherwise "no log".', 'if [ -f logs/app.log ]; then echo "big log"; else echo "no log"; fi', 'if [ -f logs/app.log ]; then echo "big log"; else echo "no log"; fi', { has: /^big log$/m, use: /\bif\b[\s\S]*\bfi\b/, useMsg: 'Use an if … then … else … fi statement.' })
    ]),
    L(6, 'Loops', ['loops'], [
      C('for and while', p('<code>for VAR in LIST; do … done</code> repeats for each word in the list. The list is often a glob, such as <code>*.txt</code>, or a command\'s output, such as <code>$(seq 1 5)</code>.') + p('<code>while CONDITION; do … done</code> repeats while the condition succeeds.'), ['for f in logs/*.log; do echo "found $f"; done', 'n=1; while [ $n -le 3 ]; do echo "round $n"; n=$((n + 1)); done']),
      T('Back up every text file', '', 'In your home folder, use a for loop to copy each *.txt file to a file with the same name plus .bak (notes.txt becomes notes.txt.bak).', 'for f in *.txt; do cp "$f" "$f.bak"; done', 'for f in *.txt; do cp "$f" "$f.bak"; done', { fs: ['notes.txt.bak', 'todo.txt.bak'], use: /\bfor\b/, useMsg: 'Use a for loop.' }),
      T('Count to five', '', 'Print the numbers 1 to 5, one per line, with a loop.', 'for i in $(seq 1 5); do echo $i; done', 'for i in $(seq 1 5); do echo $i; done', { out: true, use: /\b(for|while)\b/, useMsg: 'Use a for or while loop.' })
    ]),
    /* ---------- 8. Running a server ---------- */
    L(7, 'Installing software', ['apt', 'ubpkg'], [
      C('apt', p('Ubuntu and Debian install software as <b>packages</b> with <code>apt</code>. <code>sudo apt update</code> refreshes the list of available packages; <code>sudo apt upgrade</code> installs newer versions of what you have; <code>sudo apt install name</code> adds a package and <code>sudo apt remove name</code> removes it. <code>apt search</code> looks for one.') + p('Installing needs root, because it changes the whole system.'), ['tree', 'apt search tree', 'apt install tree']),
      T('Install tree', p('<code>tree</code> draws a folder as a tree, but it is not installed.'), 'Install the tree package, then run tree projects.', 'sudo apt install tree', ['sudo apt install tree', 'tree projects'], { pkg: 'tree', has: 'directories', hasMsg: 'Installed. Now run: tree projects' })
    ]),
    L(7, 'Services with systemctl', ['systemctl'], [
      C('systemd services', p('Long-running background programs (daemons) such as web servers are managed by <b>systemd</b> as <b>units</b>. <code>systemctl status nginx</code> shows a service\'s state.') + p('<code>start</code>, <code>stop</code> and <code>restart</code> act now. <code>enable</code> makes it start automatically at boot (it does not start it now); <code>enable --now</code> does both. Changing services needs sudo.'), ['systemctl status nginx', 'curl localhost']),
      T('Bring up the web server', '', 'Make nginx start at boot and start it right now.', 'sudo systemctl enable --now nginx', 'sudo systemctl enable --now nginx', { svc: 'nginx' }, { okMsg: 'Correct! nginx is running and enabled. Try curl localhost.' }),
      Q('start vs enable', '', 'You ran sudo systemctl enable nginx only. What happens?', ['nginx starts now and at every boot', 'nginx will start at the next boot, but is not running now', 'Nothing until you edit /etc/nginx', 'nginx starts now, but not after a reboot'], 1, 'enable only sets up the boot-time start. Use start, or enable --now, to run it immediately.')
    ]),
    L(7, 'Reading system logs', ['journalctl'], [
      C('journalctl', p('systemd collects log messages in the <b>journal</b>. <code>journalctl</code> shows them; <code>-u ssh</code> filters to one unit, <code>-n 20</code> shows the last 20 entries, <code>-p err</code> only errors, and <code>-f</code> follows new entries live.') + p('Many programs also write text logs under <code>/var/log</code>.'), ['journalctl -n 3']),
      T('Who is guessing passwords?', '', 'Show the journal entries for the ssh service that contain "Failed".', 'journalctl -u ssh | grep Failed', 'journalctl -u ssh | grep Failed', OUT)
    ]),
    L(7, 'Scheduling with cron', ['crontab5', 'crontab1'], [
      C('The five time fields', p('<b>cron</b> runs commands on a schedule. Each line of a crontab has five time fields, then the command:') + '<pre class="cron">minute  hour  day-of-month  month  day-of-week  command\n0-59    0-23  1-31          1-12   0-7 (0 or 7 = Sunday)</pre>' + p('<code>*</code> means every value, <code>*/15</code> every 15th, <code>1-5</code> a range, <code>1,3</code> a list. <code>30 6 * * 1-5</code> runs at 06:30 Monday to Friday. Shortcuts include <code>@daily</code> and <code>@reboot</code>.') + p('<code>crontab -l</code> lists your crontab and <code>crontab -e</code> edits it. Here, install one by piping text into <code>crontab -</code>.'), ['crontab -l']),
      T('A nightly backup', '', 'Schedule /home/learner/scripts/backup.sh to run every day at 02:00.', 'echo "0 2 * * * /home/learner/scripts/backup.sh" | crontab -', 'echo "0 2 * * * /home/learner/scripts/backup.sh" | crontab -', { cron: /^0 2 \* \* \* +(\/home\/learner|~)\/scripts\/backup\.sh\s*$/m }),
      Q('Read a schedule', '', 'When does */15 9-17 * * 1-5 run?', ['Every 15 hours on weekends', 'Every 15 minutes from 09:00 to 17:45, Monday to Friday', 'At 09:15 and 17:15 every day', 'On the 15th of each month'], 1, 'Minute */15 (0, 15, 30, 45), hours 9 to 17, any day of the month, any month, days of week 1–5 (Monday–Friday).')
    ]),
    L(7, 'Archives with tar', ['tar'], [
      C('tar', p('<code>tar</code> packs many files into one archive. The main options: <code>c</code> create, <code>x</code> extract, <code>t</code> list, <code>f</code> the archive file name (followed by the name), <code>z</code> compress with gzip and <code>v</code> verbose.') + p('So <code>tar -czf site.tar.gz folder</code> creates a compressed archive, <code>tar -tzf site.tar.gz</code> lists it and <code>tar -xzf site.tar.gz -C /tmp</code> extracts it into <code>/tmp</code>.'), []),
      T('Archive the website', '', 'Create a gzip-compressed archive site.tar.gz of the folder projects/website.', 'tar -czf site.tar.gz projects/website', 'tar -czf site.tar.gz projects/website', { fn: (s, runs, X) => { const n = s.lookup('/home/learner/site.tar.gz'); if (!n) return 'site.tar.gz does not exist yet.'; if (!n.archive) return 'site.tar.gz is not a tar archive.'; return /projects\/website\/index\.html/.test(n.data) ? null : 'The archive does not contain projects/website.'; } }),
      T('Look inside', '', 'List the contents of site.tar.gz without extracting it.', 'tar -tzf site.tar.gz', 'tar -tzf site.tar.gz', OUT, { setup: ['tar -czf site.tar.gz projects/website'] })
    ]),
    /* ---------- 9. Networking & SSH ---------- */
    L(8, 'Addresses and routes', ['ip', 'ipaddr', 'iproute', 'hosts'], [
      C('ip addr and ip route', p('<code>ip addr</code> lists network interfaces and their addresses: <code>lo</code> is the loopback interface (127.0.0.1, the machine itself) and <code>eth0</code> here has 10.0.0.15/24. <code>ip route</code> shows where traffic goes; the <code>default via</code> line is the gateway for every other address.') + p('Names in <code>/etc/hosts</code> are resolved before DNS on most systems.'), ['ip addr', 'ip route', 'cat /etc/hosts']),
      Q('The gateway', '', 'According to ip route, which address is this server\'s default gateway?', ['10.0.0.15', '127.0.0.1', '10.0.0.1', '10.0.0.255'], 2, 'default via 10.0.0.1 dev eth0: anything not on the local 10.0.0.0/24 network is sent to 10.0.0.1.')
    ]),
    L(8, 'Testing connections', ['ping', 'curl'], [
      C('ping and curl', p('<code>ping host</code> sends ICMP echo requests and reports replies and round-trip times; on Linux it keeps going until Ctrl+C unless you give <code>-c COUNT</code>. <code>curl URL</code> fetches a web address, which is how you test a web server from the command line.'), ['ping -c 2 db01']),
      T('Reach the database host', '', 'Send exactly 3 pings to db01.', 'ping -c 3 db01', 'ping -c 3 db01', { has: '3 packets transmitted', use: /-c\s*3/ })
    ]),
    L(8, 'SSH keys', ['sshkeygen', 'ssh', 'openssh95'], [
      C('Log in with a key', p('<code>ssh user@host</code> opens a shell on another machine. Instead of a password, you can use a <b>key pair</b>: <code>ssh-keygen -t ed25519</code> creates a private key <code>~/.ssh/id_ed25519</code> and a public key <code>~/.ssh/id_ed25519.pub</code>. Since OpenSSH 9.5, Ed25519 is also the default type.') + p('The <b>public</b> key goes on the server, in <code>~/.ssh/authorized_keys</code> (<code>ssh-copy-id</code> does this). The <b>private</b> key never leaves your machine, and must be readable only by you.'), []),
      T('Make a key pair', '', 'Generate an Ed25519 key pair with ssh-keygen.', 'ssh-keygen -t ed25519', 'ssh-keygen -t ed25519', { fs: ['.ssh', '.ssh/id_ed25519', '.ssh/id_ed25519.pub'] }),
      Q('Which file goes to the server?', '', 'Which file do you add to the server\'s ~/.ssh/authorized_keys?', ['~/.ssh/id_ed25519', '~/.ssh/id_ed25519.pub', '/etc/ssh/sshd_config', '~/.bashrc'], 1, 'Only the public key (.pub) is shared. The private key stays on your computer.')
    ])
  ];
  const API = { CHAPTERS, LESSONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
