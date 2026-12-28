"""Bundle the Python practice for the in-browser interpreter (site/python-lab/exercise.json)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXERCISE = ROOT / 'exercises/python'
RUNNER = '''import json, types, copy
from pathlib import Path
import grader

def _viz(mod, data):
    out = {}
    for sid in data.get('viz', []):
        d = data['designs'].get(sid)
        if not d:
            continue
        try:
            r = mod.compare_pins(copy.deepcopy(d))
            out[sid] = {'terminals': [{k: t.get(k) for k in ('device', 'schematic', 'pin', 'layout_net', 'mapped', 'expected', 'status')} for t in r['terminals']]}
        except NotImplementedError:
            out[sid] = {'error': 'not implemented yet'}
        except Exception as e:
            out[sid] = {'error': f'{type(e).__name__}: {e}'}
    return out

def execute(source, mode):
    mod = types.ModuleType('__main__' if mode == 'run' else 'student_solution')
    mod.__file__ = 'binding_starter.py'
    try:
        exec(compile(source, 'binding_starter.py', 'exec'), mod.__dict__)
    except SystemExit as e:
        if mode != 'run' or e.code not in (None, 0):
            raise
    if mode == 'run':
        return json.dumps({'kind': 'run'})
    data = json.loads(Path('fixtures/cases.json').read_text())
    rows = []
    for case in data['cases']:
        passed, info = grader.run_case(mod, case, data)
        status = 'pass' if passed else 'incomplete' if info == 'not implemented yet' else 'fail'
        rows.append({'name': case['name'], 'status': status, 'detail': info})
    return json.dumps({'kind': 'tests', 'rows': rows, 'viz': _viz(mod, data)})
'''
SAMPLE = '''# The lesson's worked example by hand: rename every terminal of the source inverter and compare.
nets = {"net_a": "a", "net_y": "y", "net_vss": "vss", "net_vdd": "vdd"}      # the supplied net map
devices = {"X0": "mn1", "X1": "mp1"}                                          # the supplied device map
layout = {"X0": {"G": "net_a", "D": "net_y", "S": "net_vss"}, "X1": {"G": "net_a", "D": "net_y", "S": "net_vdd"}}
schematic = {"mn1": {"G": "a", "D": "y", "S": "vss"}, "mp1": {"G": "a", "D": "y", "S": "vdd"}}
print("core:", sorted(devices.items()), sorted(nets.items()), len(devices), len(nets))
for dev in sorted(layout):
    for pin in ("G", "D", "S"):
        ln = layout[dev][pin]
        mapped = nets.get(ln)                       # None -> unbound
        expected = schematic[devices[dev]][pin]
        status = "unbound" if mapped is None else "match" if mapped == expected else "mismatch"
        print(f"{dev}.{pin}: {ln} -> {mapped}, expected {expected}: {status}")
'''
data = {'id': 'lvs06', 'filename': 'binding_starter.py',
        'starter': (EXERCISE / 'binding_starter.py').read_text(),
        'reference': (EXERCISE / 'reference/binding_reference.py').read_text(),
        'grader': (EXERCISE / 'check.py').read_text(),
        'fixtures': json.loads((EXERCISE / 'fixtures/cases.json').read_text()),
        'runner': RUNNER, 'sample': SAMPLE}
destination = ROOT / 'site/python-lab/exercise.json'
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(f'Browser Python exercise: {len(data["fixtures"]["cases"])} cases')
