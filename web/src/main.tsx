import { useState, useEffect, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers3,
  Plus,
  Shuffle,
  GitCommitHorizontal,
  Check,
  X,
  Search,
  RotateCw,
  ChevronRight,
  History,
  Filter,
} from "lucide-react";
import "./style.css";

type Test = { project: string; test: string; commit: string };
type Run = Test & { id: number; passed: boolean; note: string; created: string };
type Data = { runs: Run[]; flaky: Test[]; csrf: string; demo?: boolean };
const storageKey = "flakescope.demo.v1";

function sameTest(a: Test, b: Test) {
  return a.project === b.project && a.test === b.test && a.commit === b.commit;
}
function when(time: string) {
  return new Date(time).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function App() {
  const [data, setData] = useState<Data>({ runs: [], flaky: [], csrf: "" });
  const [project, setProject] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All runs");
  const [selected, select] = useState<Test>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLDialogElement>(null);
  const details = useRef<HTMLDialogElement>(null);
  async function load() {
    try {
      const seed: Data = await fetch("/api/results").then((r) => r.json());
      const saved = seed.demo && localStorage.getItem(storageKey);
      setData(saved ? { ...seed, ...JSON.parse(saved) } : seed);
      setError("");
    } catch {
      setError("Could not load runs. Check the Django server and refresh.");
    }
  }
  useEffect(() => {
    load();
  }, []);

  const projects = Array.from(new Set(data.runs.map((r) => r.project))).sort();
  const runs = data.runs.filter((r) => !project || r.project === project);
  const flaky = data.flaky.filter((r) => !project || r.project === project);
  const passed = runs.filter((r) => r.passed).length;
  const rate = runs.length ? Math.round((passed * 100) / runs.length) : 0;
  const attempts = (t: Test) => runs.filter((r) => sameTest(r, t));
  const visible = runs.filter((r) => {
    if ((filter === "Passed" && !r.passed) || (filter === "Failed" && r.passed)) return false;
    if (filter === "Flaky" && !flaky.some((t) => sameTest(r, t))) return false;
    return (r.project + " " + r.test + " " + r.commit).toLowerCase().includes(search.toLowerCase());
  });

  function view(t: Test) {
    select(t);
    details.current?.showModal();
  }
  function add(t?: Test) {
    details.current?.close();
    select(t);
    setError("");
    form.current?.showModal();
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const history = data.demo
        ? data.runs
            .slice(0, 249)
            .map(({ project, test, commit, passed }) => ({ project, test, commit, passed }))
        : undefined;
      const res = await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": data.csrf },
        body: JSON.stringify({ ...fields, history, passed: fields.passed === "yes" }),
      });
      if (!res.ok) {
        const fields = await res.json();
        setError(Object.values(fields).flat().join(" "));
        return;
      }
      const saved = await res.json();
      if (data.demo) {
        const { run, flaky } = saved;
        const id = (data.runs[0]?.id ?? 0) + 1;
        const snapshot = { runs: [{ ...run, id }, ...data.runs.slice(0, 249)], flaky };
        localStorage.setItem(storageKey, JSON.stringify(snapshot));
        setData({ ...data, ...snapshot });
      } else {
        await load();
      }
      form.current?.close();
      setProject("");
      setSearch("");
      setFilter("All runs");
    } catch {
      setError("Could not save. Refresh the page and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header>
        <div className="wrap top">
          <div className="brand">
            <span className="logo">
              <Layers3 />
            </span>
            FlakeScope
          </div>
          <div className="line">
            <span className="local">{data.demo ? "Browser demo" : "Local workspace"}</span>
            <button className="btn primary" onClick={() => add()}>
              <Plus />
              Add result
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="row title">
          <div>
            <h1>Test overview</h1>
            <p>Track test runs and spot inconsistent results.</p>
          </div>
          <label className="line choose">
            <Filter size={15} />
            <select
              aria-label="Project filter"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </section>
        {error && !form.current?.open && <div className="error">{error}</div>}
        <div className="summary">
          <section className="panel health">
            <h2>Pass rate</h2>
            <div className="row">
              <div
                className="donut"
                style={{
                  background: runs.length
                    ? "conic-gradient(#a59aff " + rate + "%, #ff9d88 0)"
                    : "#454065",
                }}
              >
                <strong>{rate}%</strong>
              </div>
              <div className="numbers">
                {[
                  ["Total runs", runs.length],
                  ["Passed", passed],
                  ["Failed", runs.length - passed],
                ].map(([name, n]) => (
                  <div className="row" key={name}>
                    <span>{name}</span>
                    <b>{n}</b>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="panel flaky">
            <div className="line">
              <Shuffle size={19} />
              <h2>Flaky tests</h2>
              <b className="count">{flaky.length}</b>
            </div>
            <p>Both pass and fail on the same commit. Oldest attempt on the left.</p>
            {flaky.length === 0 && <div className="empty">No mixed results in this project.</div>}
            <div className="groups">
              {flaky.map((t) => (
                <button key={JSON.stringify(t)} className="row test" onClick={() => view(t)}>
                  <div>
                    <b>{t.test}</b>
                    <small>
                      {t.project} · {t.commit}
                    </small>
                  </div>
                  <div className="line sequence">
                    {attempts(t)
                      .slice(0, 8)
                      .reverse()
                      .map((r) => (
                        <i
                          title={r.passed ? "Passed" : "Failed"}
                          key={r.id}
                          className={r.passed ? "pass" : "fail"}
                        >
                          {r.passed ? <Check /> : <X />}
                        </i>
                      ))}
                    <ChevronRight />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
        <section className="panel history">
          <div className="row filters">
            <h2>Run history</h2>
            <div className="line">
              <label className="line search">
                <Search size={16} />
                <input
                  value={search}
                  placeholder="Search tests or commits"
                  aria-label="Search"
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <select
                aria-label="Outcome"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All runs", "Passed", "Failed", "Flaky"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="run headings">
            <span>Test name</span>
            <span>Project</span>
            <span>Commit</span>
            <span>Result</span>
            <span>Run date</span>
          </div>
          {visible.map((r) => (
            <button className="run" key={r.id} onClick={() => view(r)}>
              <b>{r.test}</b>
              <span>{r.project}</span>
              <code>
                <GitCommitHorizontal size={16} />
                {r.commit.slice(0, 7)}
              </code>
              <span className={"tag " + (r.passed ? "pass" : "fail")}>
                {r.passed ? "Passed" : "Failed"}
              </span>
              <span>{when(r.created)}</span>
              <ChevronRight />
            </button>
          ))}
          {!visible.length && (
            <div className="empty">No runs found. Change the filters or add a result.</div>
          )}
        </section>
        <footer>
          {data.demo ? (
            <>
              Your latest 250 results are saved in this browser.{" "}
              <button
                onClick={() => {
                  if (confirm("Clear your saved results and restore the examples?")) {
                    localStorage.removeItem(storageKey);
                    location.reload();
                  }
                }}
              >
                Reset demo
              </button>
            </>
          ) : (
            "FlakeScope · Results are stored locally in SQLite. Shopfront and Core API start with sample runs."
          )}
          {data.demo && (
            <>
              {" "}
              ·{" "}
              <a href="https://github.com/techmannih/FlakeScope" rel="noreferrer" target="_blank">
                Source on GitHub
              </a>
            </>
          )}
        </footer>
      </main>
      <dialog ref={details}>
        <div className="row">
          <h2 className="line">
            <History size={19} />
            Test attempts
          </h2>
          <button aria-label="Close" onClick={() => details.current?.close()}>
            <X />
          </button>
        </div>
        {selected && (
          <>
            <h3>{selected.test}</h3>
            <p>
              {selected.project} · {selected.commit}
            </p>
            {attempts(selected).map((r) => (
              <div key={r.id} className="attempt">
                <div className="row">
                  <span className={"tag " + (r.passed ? "pass" : "fail")}>
                    {r.passed ? "Passed" : "Failed"}
                  </span>
                  <small>{when(r.created)}</small>
                </div>
                {r.note && <p>{r.note}</p>}
              </div>
            ))}
            <button className="btn primary" onClick={() => add(selected)}>
              <RotateCw />
              Record another attempt
            </button>
          </>
        )}
      </dialog>
      <dialog ref={form} onClose={() => setError("")}>
        <div className="row">
          <h2>Add test result</h2>
          <button aria-label="Close" onClick={() => form.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          Record one attempt. Keep the same commit for a rerun.{" "}
          {data.demo && "Use sample data only."}
        </p>
        {form.current?.open && error && <div className="error">{error}</div>}
        <form key={JSON.stringify(selected) + data.runs.length} onSubmit={save}>
          <label>
            Project
            <input
              list="projects"
              name="project"
              defaultValue={selected?.project || project}
              required
              maxLength={60}
              placeholder="Shopfront"
            />
          </label>
          <datalist id="projects">
            {projects.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </datalist>
          <label>
            Test name
            <input
              name="test"
              required
              maxLength={100}
              defaultValue={selected?.test}
              placeholder="checkout.submit_order"
            />
          </label>
          <label>
            Commit ID
            <input
              name="commit"
              defaultValue={selected?.commit}
              required
              pattern="[a-fA-F0-9]{7,40}"
              title="7 to 40 hexadecimal characters"
              placeholder="31db4c2"
            />
          </label>
          <label>
            Result
            <select name="passed">
              <option value="yes">Passed</option>
              <option value="no">Failed</option>
            </select>
          </label>
          <label>
            Note (optional)
            <textarea name="note" maxLength={400} placeholder="Error message or observation" />
          </label>
          <button className="btn primary" disabled={busy}>
            Save result
          </button>
        </form>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
