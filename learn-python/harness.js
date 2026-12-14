/* Learn Python: the Python side of the runner. It runs a learner's program line by line
   and records, for every step, the line, the call stack, every variable and object, and
   how much output had been printed. Loaded into Pyodide by runner.js. */
(function (root) {
  const HARNESS = String.raw`
import sys, io, json, types, traceback, builtins, os, shutil

_LP_MAX = 2000
_LP_LIGHT = 300000
_LP_DIR = '/home/pyodide/lesson'
_LP_SKIP = {'__module__', '__dict__', '__weakref__', '__doc__', '__qualname__', '__firstlineno__', '__static_attributes__'}

class _LPStop(BaseException):
    pass

def _lp_args(fn):
    c = fn.__code__
    names = c.co_varnames
    ac, kc = c.co_argcount, c.co_kwonlyargcount
    pos = list(names[:ac])
    kwo = list(names[ac:ac + kc])
    i = ac + kc
    va = vk = None
    if c.co_flags & 4:
        va = '*' + names[i]
        i += 1
    if c.co_flags & 8:
        vk = '**' + names[i]
    return pos + ([va] if va else []) + kwo + ([vk] if vk else [])

def _lp_exec(code, inputs, mode, tests=None):
    out = io.StringIO()
    steps = []
    ids = {}
    keep = []
    queue = [str(x) for x in inputs]
    count = [0]
    echo = mode == 'trace'

    def fake_input(prompt=''):
        if echo:
            out.write(str(prompt))
        if not queue:
            raise EOFError('the program asked for input, but the Input box has no more lines')
        v = queue.pop(0)
        if echo:
            out.write(v + '\n')
        return v

    bi = dict(builtins.__dict__)
    bi['input'] = fake_input
    g = {'__name__': '__main__', '__builtins__': bi}

    def label(o):
        k = id(o)
        if k not in ids:
            ids[k] = len(ids) + 1
            keep.append(o)
        return ids[k]

    def enc(v, heap, depth=0):
        if v is None or isinstance(v, (bool, int, float, complex)):
            return ['v', repr(v), type(v).__name__]
        if isinstance(v, str):
            r = repr(v)
            if len(r) > 70:
                r = r[:66] + '…' + r[0]
            return ['v', r, 'str']
        n = label(v)
        key = str(n)
        if key in heap or depth > 8:
            return ['ref', n]
        heap[key] = None
        try:
            if isinstance(v, (list, tuple, set, frozenset)):
                items = list(v)
                if isinstance(v, (set, frozenset)):
                    try:
                        items = sorted(items)
                    except Exception:
                        pass
                heap[key] = [type(v).__name__, [enc(x, heap, depth + 1) for x in items[:50]], len(items)]
            elif isinstance(v, dict):
                heap[key] = ['dict', [[enc(k, heap, depth + 1), enc(x, heap, depth + 1)] for k, x in list(v.items())[:50]], len(v)]
            elif isinstance(v, types.MethodType):
                heap[key] = ['function', v.__func__.__name__, _lp_args(v.__func__), 'method of ' + type(v.__self__).__name__]
            elif isinstance(v, types.FunctionType):
                heap[key] = ['function', 'lambda' if v.__name__ == '<lambda>' else v.__name__, _lp_args(v), '']
            elif isinstance(v, type):
                heap[key] = ['class', v.__name__, [[k, enc(x, heap, depth + 1)] for k, x in vars(v).items() if k not in _LP_SKIP], [b.__name__ for b in v.__bases__ if b is not object]]
            elif isinstance(v, types.ModuleType):
                heap[key] = ['module', v.__name__]
            elif isinstance(v, types.GeneratorType):
                heap[key] = ['generator', v.__name__, 'finished' if v.gi_frame is None else ('paused' if v.gi_frame.f_lasti >= 0 else 'not started')]
            elif hasattr(v, '__dict__') and type(v).__module__ == '__main__' and not isinstance(v, BaseException):
                heap[key] = ['object', type(v).__name__, [[k, enc(x, heap, depth + 1)] for k, x in vars(v).items()]]
            else:
                heap[key] = ['other', type(v).__name__, repr(v)[:90]]
        except Exception:
            heap[key] = ['other', type(v).__name__, '?']
        return ['ref', n]

    def snap(frame, event, arg=None):
        if len(steps) >= _LP_MAX:
            raise _LPStop()
        chain = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == '<lesson>':
                chain.append(f)
            f = f.f_back
        chain.reverse()
        heap = {}
        frames = []
        for f in chain:
            glob = f.f_code.co_name == '<module>'
            loc = f.f_globals if glob else f.f_locals
            vs = [[k, enc(v, heap)] for k, v in list(loc.items()) if not (k.startswith('__') and k.endswith('__'))]
            frames.append(['Global' if glob else f.f_code.co_name, vs, f.f_lineno])
        ev = event
        if event == 'return' and frame.f_code.co_flags & 0x20:
            ev = 'yield'
        st = {'line': frame.f_lineno, 'ev': ev, 'frames': frames, 'heap': heap, 'out': len(out.getvalue())}
        if event == 'return' and frame.f_code.co_name != '<module>':
            st['ret'] = enc(arg, heap)
        steps.append(st)

    def tr(frame, event, arg):
        if frame.f_code.co_filename != '<lesson>':
            return None
        if mode != 'trace':
            if event == 'line':
                count[0] += 1
                if count[0] > _LP_LIGHT:
                    raise _LPStop()
            return tr
        if event == 'call' and frame.f_code.co_name == '<module>':
            return tr
        if event in ('line', 'call', 'return'):
            snap(frame, event, arg)
        return tr

    shutil.rmtree(_LP_DIR, ignore_errors=True)
    os.makedirs(_LP_DIR, exist_ok=True)
    os.chdir(_LP_DIR)
    try:
        co = compile(code, '<lesson>', 'exec')
    except SyntaxError as e:
        return {'steps': [], 'out': '', 'err': {'type': type(e).__name__, 'msg': e.msg, 'line': e.lineno, 'col': e.offset, 'text': (e.text or '').rstrip('\n')}}
    err = None
    old = sys.stdout
    sys.stdout = out
    sys.settrace(tr)
    try:
        exec(co, g)
        sys.settrace(None)
        if tests:
            exec(compile(tests, '<tests>', 'exec'), g)
    except _LPStop:
        err = {'type': 'TooManySteps', 'msg': 'stopped after %d steps' % (_LP_MAX if mode == 'trace' else _LP_LIGHT), 'line': steps[-1]['line'] if steps else None}
    except BaseException as e:
        tb = traceback.extract_tb(e.__traceback__)
        line = None
        for fr in tb:
            if fr.filename == '<lesson>':
                line = fr.lineno
        err = {'type': type(e).__name__, 'msg': str(e), 'line': line, 'test': any(fr.filename == '<tests>' for fr in tb)}
    finally:
        sys.settrace(None)
        sys.stdout = old
    return {'steps': steps, 'out': out.getvalue(), 'err': err}

def _lp_run(code, inputs):
    return json.dumps(_lp_exec(code, list(inputs), 'trace'), default=str)

def _lp_check(code, inputs, tests):
    r = _lp_exec(code, list(inputs), 'light', tests or None)
    return json.dumps({'out': r['out'], 'err': r['err']}, default=str)
`;
  if (typeof module !== 'undefined' && module.exports) module.exports = HARNESS; else root.PY_HARNESS = HARNESS;
})(this);
