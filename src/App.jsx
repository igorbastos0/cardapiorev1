import React, { useMemo, useState, useEffect } from "react";

// Simple icons (lucide-react style placeholders)
const Icon = ({ label }) => (
  <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-black/10 text-[10px] font-medium">{label}</span>
);

// Seed data
const seedMesas = Array.from({ length: 12 }).map((_, i) => ({
  id: i + 1,
  numero: String(i + 1).padStart(2, "0"),
  setor: i % 3 === 0 ? "Varanda" : i % 3 === 1 ? "Interno" : "Externo",
  capacidade: [2, 4, 6, 8][i % 4],
  status: i % 4 === 0 ? "Livre" : i % 4 === 1 ? "Ocupada" : i % 4 === 2 ? "Aguardando" : "Em limpeza",
}));

const seedGarcons = [
  { id: 1, nome: "João", codigo: "J01", ativo: true, abertas: 3, ultimoAcesso: "13:05" },
  { id: 2, nome: "Maria", codigo: "M02", ativo: true, abertas: 2, ultimoAcesso: "12:40" },
  { id: 3, nome: "Lucas", codigo: "L03", ativo: false, abertas: 0, ultimoAcesso: "ontem" },
];

const catalogo = [
  { id: 101, nome: "Heineken 600ml", preco: 14.9, estacao: "Bar" },
  { id: 102, nome: "Refrigerante Lata", preco: 7.9, estacao: "Bar" },
  { id: 201, nome: "Picanha 300g", preco: 69.9, estacao: "Cozinha" },
  { id: 202, nome: "Burger Smash", preco: 34.9, estacao: "Cozinha" },
  { id: 301, nome: "Petit Gâteau", preco: 22.0, estacao: "Sobremesa" },
];

// Utilities
const currency = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Shared UI
const Button = ({ children, className = "", ...props }) => (
  <button
    className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm shadow-sm ring-1 ring-black/10 hover:shadow ${className}`}
    {...props}
  >
    {children}
  </button>
);

const Badge = ({ children, tone = "slate" }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs bg-${tone}-100 text-${tone}-700`}>{children}</span>
);

const Card = ({ title, right, children }) => (
  <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-base font-semibold">{title}</h3>
      {right}
    </div>
    {children}
  </div>
);

// Sidebar Navigation
const NAV = [
  { key: "operacao", label: "Operação", icon: "OP" },
  { key: "mesas", label: "Mesas", icon: "ME" },
  { key: "garcons", label: "Garçons", icon: "GA" },
  { key: "cobranca", label: "Cobrança", icon: "$" },
  { key: "comandas", label: "Comandas", icon: "CO" },
  { key: "kds", label: "Cozinha (KDS)", icon: "K" },
  { key: "caixa", label: "Caixa", icon: "CX" },
  { key: "relatorios", label: "Relatórios", icon: "RL" },
  { key: "qrDemo", label: "Cliente (QR)", icon: "QR" },
];

export default function App() {
  const [route, setRoute] = useState("operacao");
  const [mesas, setMesas] = useState(seedMesas);
  const [garcons, setGarcons] = useState(seedGarcons);
  const [comandas, setComandas] = useState([]); // {id, mesaId, garcomId, itens:[], status}
  const [taxaServico, setTaxaServico] = useState(10);
  const [aplicaTaxaAuto, setAplicaTaxaAuto] = useState(true);

  const kpis = useMemo(() => {
    const abertas = comandas.filter((c) => c.status === "aberta");
    const total = abertas.reduce((acc, c) => acc + totalComanda(c, taxaServico, aplicaTaxaAuto), 0);
    const ticket = abertas.length ? total / abertas.length : 0;
    return { abertas: abertas.length, ticket };
  }, [comandas, taxaServico, aplicaTaxaAuto]);

  const abrirComanda = (mesaId, garcomId) => {
    const mesa = mesas.find((m) => m.id === mesaId);
    if (!mesa || mesa.status !== "Livre") return;
    const id = Math.floor(Math.random() * 10000);
    setComandas((prev) => [
      ...prev,
      { id, mesaId, garcomId, itens: [], status: "aberta", createdAt: new Date().toISOString() },
    ]);
    setMesas((prev) => prev.map((m) => (m.id === mesaId ? { ...m, status: "Ocupada" } : m)));
    setRoute("comandas");
  };

  const adicionarItem = (comandaId, produtoId, quantidade = 1, obs = "") => {
    const prod = catalogo.find((p) => p.id === produtoId);
    if (!prod) return;
    setComandas((prev) =>
      prev.map((c) =>
        c.id === comandaId
          ? {
              ...c,
              itens: [
                ...c.itens,
                {
                  id: Math.random().toString(36).slice(2),
                  produtoId,
                  nome: prod.nome,
                  preco: prod.preco,
                  quantidade,
                  obs,
                  estacao: prod.estacao,
                  status: "NOVO",
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : c
      )
    );
  };

  const atualizarStatusItem = (itemId, status) => {
    setComandas((prev) =>
      prev.map((c) => ({
        ...c,
        itens: c.itens.map((it) => (it.id === itemId ? { ...it, status } : it)),
      }))
    );
  };

  const encerrarComanda = (comandaId) => {
    setComandas((prev) => prev.map((c) => (c.id === comandaId ? { ...c, status: "fechada" } : c)));
    const cmd = comandas.find((c) => c.id === comandaId);
    if (cmd) setMesas((prev) => prev.map((m) => (m.id === cmd.mesaId ? { ...m, status: "Em limpeza" } : m)));
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <aside className="sticky top-0 hidden h-screen w-64 flex-shrink-0 border-r border-black/10 bg-white p-4 lg:block">
        <div className="mb-6 flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-indigo-600" />
          <div className="font-semibold">Comandas App</div>
        </div>
        <nav className="grid gap-1">
          {NAV.map((n) => (
            <button
              key={n.key}
              onClick={() => setRoute(n.key)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-indigo-50 ${route === n.key ? "bg-indigo-100" : ""}`}
            >
              <Icon label={n.icon} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="mt-6 text-xs text-slate-500">Protótipo navegável (demo)</div>
      </aside>

      <main className="mx-auto w-full max-w-7xl p-4 lg:p-8">
        <Header kpis={kpis} />
        {route === "operacao" && (
          <MapaSalao mesas={mesas} garcons={garcons} onAbrir={abrirComanda} />
        )}
        {route === "mesas" && (
          <MesasList mesas={mesas} setMesas={setMesas} />
        )}
        {route === "garcons" && (
          <GarconsList garcons={garcons} setGarcons={setGarcons} />
        )}
        {route === "cobranca" && (
          <Cobranca
            taxaServico={taxaServico}
            setTaxaServico={setTaxaServico}
            aplica={aplicaTaxaAuto}
            setAplica={setAplicaTaxaAuto}
          />
        )}
        {route === "comandas" && (
          <PainelComandas
            comandas={comandas}
            mesas={mesas}
            garcons={garcons}
            onAddItem={adicionarItem}
            onEncerrar={encerrarComanda}
            taxaServico={taxaServico}
            aplicaTaxaAuto={aplicaTaxaAuto}
          />
        )}
        {route === "kds" && (
          <KDS comandas={comandas} onUpdateItem={atualizarStatusItem} />
        )}
        {route === "caixa" && (
          <Caixa
            comandas={comandas}
            mesas={mesas}
            garcons={garcons}
            taxaServico={taxaServico}
            aplicaTaxaAuto={aplicaTaxaAuto}
            onEncerrar={encerrarComanda}
          />
        )}
        {route === "relatorios" && (
          <Relatorios comandas={comandas} taxaServico={taxaServico} aplicaTaxaAuto={aplicaTaxaAuto} />
        )}
        {route === "qrDemo" && (
          <ClienteQRDemo catalogo={catalogo} />
        )}
      </main>
    </div>
  );
}

const Header = ({ kpis }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <h1 className="text-2xl font-bold">Operação do Salão</h1>
    <div className="flex gap-3">
      <div className="rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-black/10">Comandas abertas: <b>{kpis.abertas}</b></div>
      <div className="rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-black/10">Ticket médio: <b>{currency(kpis.ticket)}</b></div>
    </div>
  </div>
);

function MapaSalao({ mesas, garcons, onAbrir }) {
  const [garcomId, setGarcomId] = useState(garcons[0]?.id);
  return (
    <div className="grid gap-6">
      <Card title="Mapa do Salão" right={<div className="flex items-center gap-2"><span className="text-sm">Garçom:</span><select value={garcomId} onChange={(e)=>setGarcomId(Number(e.target.value))} className="rounded-xl border px-3 py-1.5 text-sm"><option value="">—</option>{garcons.map(g=> <option key={g.id} value={g.id}>{g.nome}</option>)}</select></div>}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {mesas.map((m) => (
            <div key={m.id} className={`rounded-2xl border p-4 ${m.status === "Livre" ? "bg-emerald-50" : m.status === "Ocupada" ? "bg-indigo-50" : m.status === "Aguardando" ? "bg-amber-50" : "bg-fuchsia-50"}`}>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-sm text-slate-500">Mesa</div>
                <Badge tone={m.status === "Livre" ? "emerald" : m.status === "Ocupada" ? "indigo" : m.status === "Aguardando" ? "amber" : "fuchsia"}>{m.status}</Badge>
              </div>
              <div className="mb-4 text-2xl font-bold">{m.numero}</div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <div>{m.setor}</div>
                <div>{m.capacidade} pessoas</div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button className="bg-white" disabled={m.status !== "Livre" || !garcomId} onClick={() => onAbrir(m.id, garcomId)}>
                  <Icon label="+" /> Abrir comanda
                </Button>
                <Button className="bg-white">Ver</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function MesasList({ mesas, setMesas }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ numero: "", setor: "Interno", capacidade: 4, status: "Livre" });
  const addMesa = () => {
    const id = Math.max(0, ...mesas.map((m) => m.id)) + 1;
    setMesas([...mesas, { id, ...form }]);
    setShow(false);
  };
  return (
    <div className="grid gap-6">
      <Card title="Mesas" right={<Button onClick={()=>setShow(true)}><Icon label="+"/>Nova mesa</Button>}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-2">Nº</th><th>Setor</th><th>Capacidade</th><th>Status</th><th>QR</th><th></th>
            </tr>
          </thead>
          <tbody>
            {mesas.map((m)=> (
              <tr key={m.id} className="border-t">
                <td className="py-2">{m.numero}</td>
                <td>{m.setor}</td>
                <td>{m.capacidade}</td>
                <td>{m.status}</td>
                <td><Button className="bg-white text-xs">Gerar QR</Button></td>
                <td className="text-right"><Button className="bg-white text-xs">Editar</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {show && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 text-lg font-semibold">Nova mesa</div>
            <div className="grid gap-3">
              <label className="grid text-sm">Número
                <input className="rounded-xl border px-3 py-2" value={form.numero} onChange={(e)=>setForm({...form, numero:e.target.value})}/>
              </label>
              <label className="grid text-sm">Setor
                <select className="rounded-xl border px-3 py-2" value={form.setor} onChange={(e)=>setForm({...form, setor:e.target.value})}>
                  <option>Interno</option><option>Externo</option><option>Varanda</option>
                </select>
              </label>
              <label className="grid text-sm">Capacidade
                <input type="number" className="rounded-xl border px-3 py-2" value={form.capacidade} onChange={(e)=>setForm({...form, capacidade:Number(e.target.value)})}/>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button className="bg-white" onClick={()=>setShow(false)}>Cancelar</Button>
                <Button className="bg-indigo-600 text-white" onClick={addMesa}>Salvar</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GarconsList({ garcons, setGarcons }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ nome: "", codigo: "", ativo: true });
  const add = () => {
    const id = Math.max(0, ...garcons.map((g) => g.id)) + 1;
    setGarcons([...garcons, { id, ...form, abertas: 0, ultimoAcesso: "agora" }]);
    setShow(false);
  };
  return (
    <div className="grid gap-6">
      <Card title="Garçons" right={<Button onClick={()=>setShow(true)}><Icon label="+"/>Novo garçom</Button>}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500"><th className="py-2">Nome</th><th>Código</th><th>Status</th><th>Comandas ativas</th><th>Último acesso</th></tr>
          </thead>
          <tbody>
            {garcons.map((g)=> (
              <tr key={g.id} className="border-t">
                <td className="py-2">{g.nome}</td>
                <td>{g.codigo}</td>
                <td>{g.ativo ? <Badge tone="emerald">Ativo</Badge> : <Badge tone="slate">Inativo</Badge>}</td>
                <td>{g.abertas}</td>
                <td>{g.ultimoAcesso}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {show && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 text-lg font-semibold">Novo garçom</div>
            <div className="grid gap-3">
              <label className="grid text-sm">Nome
                <input className="rounded-xl border px-3 py-2" value={form.nome} onChange={(e)=>setForm({...form, nome:e.target.value})}/>
              </label>
              <label className="grid text-sm">Código (único)
                <input className="rounded-xl border px-3 py-2" value={form.codigo} onChange={(e)=>setForm({...form, codigo:e.target.value})}/>
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.ativo} onChange={(e)=>setForm({...form, ativo:e.target.checked})}/> Ativo
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button className="bg-white" onClick={()=>setShow(false)}>Cancelar</Button>
                <Button className="bg-indigo-600 text-white" onClick={add}>Salvar</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Cobranca({ taxaServico, setTaxaServico, aplica, setAplica }) {
  const [consumoMinMesa, setConsumoMinMesa] = useState(0);
  const [consumoMinCliente, setConsumoMinCliente] = useState(0);
  const [arred, setArred] = useState("Matemático");
  const [gorjetas, setGorjetas] = useState([5,10,12]);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="Taxa de serviço">
        <div className="grid gap-3 text-sm">
          <label className="grid">% Taxa (0–15)
            <input type="number" min={0} max={15} className="rounded-xl border px-3 py-2" value={taxaServico} onChange={(e)=>setTaxaServico(Number(e.target.value))}/>
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={aplica} onChange={(e)=>setAplica(e.target.checked)}/> Aplicar automaticamente nas novas comandas
          </label>
          <p className="text-slate-500">Alterações afetam apenas novas comandas.</p>
        </div>
      </Card>
      <Card title="Consumo mínimo & Arredondamento">
        <div className="grid gap-3 text-sm">
          <label className="grid">Consumo mínimo por mesa
            <input type="number" className="rounded-xl border px-3 py-2" value={consumoMinMesa} onChange={(e)=>setConsumoMinMesa(Number(e.target.value))}/>
          </label>
          <label className="grid">Consumo mínimo por cliente
            <input type="number" className="rounded-xl border px-3 py-2" value={consumoMinCliente} onChange={(e)=>setConsumoMinCliente(Number(e.target.value))}/>
          </label>
          <label className="grid">Arredondamento
            <select className="rounded-xl border px-3 py-2" value={arred} onChange={(e)=>setArred(e.target.value)}>
              <option>Para cima</option>
              <option>Matemático</option>
              <option>Para baixo</option>
            </select>
          </label>
        </div>
      </Card>
      <Card title="Gorjeta sugerida">
        <div className="flex flex-wrap items-center gap-2">
          {gorjetas.map((g, idx)=> (
            <span key={idx} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">{g}% <button className="text-slate-500" onClick={()=>setGorjetas(gorjetas.filter((x)=>x!==g))}>×</button></span>
          ))}
          <Button className="bg-white text-sm" onClick={()=>setGorjetas([...gorjetas, 8])}><Icon label="+"/>Adicionar 8%</Button>
        </div>
      </Card>
      <Card title="Pré-visualização">
        <div className="text-sm text-slate-600">Subtotal R$ 100,00 → Taxa {taxaServico}% = {currency(100*taxaServico/100)} → Total {currency(100 + 100*taxaServico/100)}</div>
      </Card>
    </div>
  );
}

function totalComanda(c, taxaServico, aplica) {
  const subtotal = c.itens.reduce((acc, it) => acc + it.preco * it.quantidade, 0);
  const taxa = aplica ? (subtotal * taxaServico) / 100 : 0;
  return subtotal + taxa;
}

function PainelComandas({ comandas, mesas, garcons, onAddItem, onEncerrar, taxaServico, aplicaTaxaAuto }) {
  const [busca, setBusca] = useState("");
  const [selecionada, setSelecionada] = useState(null);
  const filtradas = comandas.filter((c) => {
    const mesa = mesas.find((m) => m.id === c.mesaId);
    const g = garcons.find((x) => x.id === c.garcomId);
    const q = `${c.id} ${mesa?.numero} ${g?.nome}`.toLowerCase();
    return q.includes(busca.toLowerCase()) && c.status !== "fechada";
  });

  return (
    <div className="grid gap-6">
      <Card title="Comandas em tempo real" right={<input placeholder="Buscar por mesa/garçom" className="rounded-xl border px-3 py-1.5 text-sm" value={busca} onChange={(e)=>setBusca(e.target.value)} /> }>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtradas.map((c) => {
            const mesa = mesas.find((m) => m.id === c.mesaId);
            const g = garcons.find((x) => x.id === c.garcomId);
            const total = totalComanda(c, taxaServico, aplicaTaxaAuto);
            return (
              <div key={c.id} className="rounded-2xl border bg-white p-4">
                <div className="mb-1 text-sm text-slate-500">Comanda #{c.id}</div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xl font-bold">Mesa {mesa?.numero}</div>
                  <Badge tone="indigo">{g?.nome}</Badge>
                </div>
                <div className="mb-3 text-sm text-slate-600">Itens: {c.itens.length} • Total parcial: <b>{currency(total)}</b></div>
                <div className="flex gap-2">
                  <Button className="bg-white" onClick={()=>setSelecionada(c)}>Ver detalhes</Button>
                  <Button className="bg-emerald-600 text-white" onClick={()=>onAddItem(c.id, 101, 1)}>+ Heineken</Button>
                </div>
              </div>
            );
          })}
          {filtradas.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed p-8 text-center text-slate-500">Nenhuma comanda aberta.</div>
          )}
        </div>
      </Card>

      {selecionada && (
        <ComandaDetalhe
          comanda={selecionada}
          onClose={()=>setSelecionada(null)}
          onAddItem={onAddItem}
          onEncerrar={onEncerrar}
          taxaServico={taxaServico}
          aplicaTaxaAuto={aplicaTaxaAuto}
        />
      )}
    </div>
  );
}

function ComandaDetalhe({ comanda, onClose, onAddItem, onEncerrar, taxaServico, aplicaTaxaAuto }) {
  const [tab, setTab] = useState("itens");
  const subtotal = comanda.itens.reduce((acc, it) => acc + it.preco * it.quantidade, 0);
  const taxa = aplicaTaxaAuto ? (subtotal * taxaServico) / 100 : 0;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
      <div className="h-[85vh] w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <div className="text-lg font-semibold">Comanda #{comanda.id}</div>
          <div className="flex items-center gap-2"><Button className="bg-white" onClick={onClose}>Fechar</Button></div>
        </div>
        <div className="flex gap-2 border-b p-2">
          {['itens','pagamento','historico'].map(k => (
            <button key={k} onClick={()=>setTab(k)} className={`rounded-xl px-4 py-2 text-sm ${tab===k? 'bg-indigo-600 text-white':'bg-slate-100'}`}>{k.toUpperCase()}</button>
          ))}
        </div>
        <div className="grid h-[calc(85vh-116px)] grid-cols-1 md:grid-cols-3">
          <div className="col-span-2 overflow-auto p-4">
            {tab === 'itens' && (
              <div className="grid gap-3">
                {comanda.itens.map((it)=> (
                  <div key={it.id} className="rounded-2xl border bg-white p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{it.nome} <span className="text-slate-400">×{it.quantidade}</span></div>
                      <div className="text-slate-600">{currency(it.preco * it.quantidade)}</div>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-slate-500"><Badge tone="slate">{it.estacao}</Badge> Status: {it.status}</div>
                    {it.obs && <div className="mt-1 text-slate-500">Obs: {it.obs}</div>}
                  </div>
                ))}
                {comanda.itens.length === 0 && (
                  <div className="rounded-2xl border border-dashed p-8 text-center text-slate-500">Nenhum item ainda. Adicione pelo painel ao lado.</div>
                )}
              </div>
            )}
            {tab === 'pagamento' && (
              <div className="text-sm text-slate-600">Pagamento desta comanda é feito no módulo Caixa.</div>
            )}
            {tab === 'historico' && (
              <div className="text-sm text-slate-600">Histórico (demo): Abertura, inclusão de itens, mudanças de status…</div>
            )}
          </div>
          <div className="border-l p-4">
            <div className="mb-3 text-sm font-semibold">Adicionar item</div>
            <div className="grid gap-2">
              {catalogo.map((p)=> (
                <Button key={p.id} className="bg-white justify-between" onClick={()=>onAddItem(comanda.id, p.id)}>
                  <div className="flex items-center gap-2"><Badge tone="slate">{p.estacao}</Badge> {p.nome}</div>
                  <div className="font-semibold">{currency(p.preco)}</div>
                </Button>
              ))}
            </div>
            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{currency(subtotal)}</span></div>
              <div className="flex justify-between"><span>Taxa {taxaServico}%</span><span>{currency(taxa)}</span></div>
              <div className="mt-2 flex items-center justify-between text-base font-semibold"><span>Total</span><span>{currency(subtotal+taxa)}</span></div>
              <div className="mt-3 flex gap-2">
                <Button className="bg-emerald-600 text-white" onClick={()=>alert('Enviar para Caixa')}>Enviar para Caixa</Button>
                <Button className="bg-white" onClick={()=>onEncerrar(comanda.id)}>Encerrar (forçar)</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KDS({ comandas, onUpdateItem }) {
  const tickets = useMemo(()=> {
    const itens = comandas.flatMap((c)=> c.itens.map((it)=> ({...it, comandaId: c.id})));
    return itens;
  }, [comandas]);
  const lados = {
    NOVO: tickets.filter((t)=> t.status === 'NOVO'),
    EM_PREPARO: tickets.filter((t)=> t.status === 'EM_PREPARO'),
    PRONTO: tickets.filter((t)=> t.status === 'PRONTO'),
  };
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {Object.entries(lados).map(([status, lista])=> (
        <Card key={status} title={status}>
          <div className="grid gap-3">
            {lista.map((t)=> (
              <div key={t.id} className="rounded-2xl border bg-white p-3 text-sm">
                <div className="flex items-center justify-between"><div className="font-semibold">{t.nome}</div><Badge tone="slate">{t.estacao}</Badge></div>
                <div className="mt-1 text-slate-500">Comanda #{t.comandaId}</div>
                <div className="mt-2 flex gap-2">
                  {status === 'NOVO' && <Button className="bg-white" onClick={()=>onUpdateItem(t.id, 'EM_PREPARO')}>Iniciar preparo</Button>}
                  {status === 'EM_PREPARO' && <Button className="bg-white" onClick={()=>onUpdateItem(t.id, 'PRONTO')}>Pronto</Button>}
                  {status === 'PRONTO' && <Button className="bg-white" onClick={()=>onUpdateItem(t.id, 'EM_PREPARO')}>Reabrir</Button>}
                </div>
              </div>
            ))}
            {lista.length===0 && <div className="rounded-2xl border border-dashed p-8 text-center text-slate-500">Sem tickets</div>}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Caixa({ comandas, mesas, garcons, taxaServico, aplicaTaxaAuto, onEncerrar }) {
  const abertas = comandas.filter((c)=> c.status === 'aberta');
  const [sel, setSel] = useState(aertasFirst(abertas));
  useEffect(()=> { setSel(aertasFirst(abertas)); }, [comandas]);
  const cmd = abertas.find((c)=> c.id === sel);
  const mesa = mesas.find((m)=> m.id === cmd?.mesaId);
  const gar = garcons.find((g)=> g.id === cmd?.garcomId);
  const subtotal = cmd ? cmd.itens.reduce((acc, it)=> acc + it.preco*it.quantidade, 0) : 0;
  const taxa = cmd && aplicaTaxaAuto ? subtotal*taxaServico/100 : 0;
  const [pagamentos, setPagamentos] = useState([]); // {tipo, valor, status}
  const totalPago = pagamentos.reduce((a,p)=> a + p.valor, 0);
  const total = subtotal + taxa;
  const falta = Math.max(0, total - totalPago);

  const addPag = (tipo) => {
    const valor = falta;
    setPagamentos([...pagamentos, { tipo, valor, status: tipo === 'PIX' ? 'Aguardando' : 'Confirmado' }]);
  };

  const confirmarPIX = () => setPagamentos(pagamentos.map((p)=> p.tipo==='PIX'? {...p, status:'Confirmado'}: p));

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="Selecionar comanda">
        <div className="grid gap-2">
          <select className="rounded-xl border px-3 py-2" value={sel ?? ''} onChange={(e)=>setSel(Number(e.target.value))}>
            {abertas.map((c)=> {
              const m = mesas.find((x)=> x.id === c.mesaId);
              return <option key={c.id} value={c.id}>#{c.id} — Mesa {m?.numero} ({c.itens.length} itens)</option>
            })}
          </select>
          {!cmd && <div className="text-sm text-slate-500">Nenhuma comanda aberta.</div>}
        </div>
      </Card>
      <Card title="Resumo & Pagamento" right={cmd && <Badge tone="indigo">{gar?.nome}</Badge>}>
        {cmd ? (
          <div className="grid gap-3 text-sm">
            <div className="text-slate-600">Mesa {mesa?.numero} • Comanda #{cmd.id}</div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <div className="flex justify-between"><span>Subtotal</span><span>{currency(subtotal)}</span></div>
              <div className="flex justify-between"><span>Taxa {taxaServico}%</span><span>{currency(taxa)}</span></div>
              <div className="mt-2 flex justify-between text-base font-semibold"><span>Total</span><span>{currency(total)}</span></div>
            </div>
            <div>
              <div className="mb-2 font-medium">Pagamentos</div>
              <div className="grid gap-2">
                {pagamentos.map((p, i)=> (
                  <div key={i} className="flex items-center justify-between rounded-xl border bg-white px-3 py-2">
                    <div className="flex items-center gap-2"><Badge tone="slate">{p.tipo}</Badge>{currency(p.valor)}</div>
                    <div className="text-slate-500 text-xs">{p.status}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button className="bg-white" onClick={()=>addPag('PIX')}><Icon label="PIX"/>PIX</Button>
                <Button className="bg-white" onClick={()=>addPag('Cartão')}><Icon label="CC"/>Cartão</Button>
                <Button className="bg-white" onClick={()=>addPag('Dinheiro')}><Icon label="$"/>Dinheiro</Button>
                <Button className="bg-emerald-600 text-white" onClick={confirmarPIX}>Confirmar PIX</Button>
              </div>
              <div className="mt-3 text-slate-600">Falta pagar: <b>{currency(falta)}</b></div>
              <div className="mt-3 flex gap-2">
                <Button className="bg-indigo-600 text-white" disabled={falta>0} onClick={()=> onEncerrar(cmd.id)}>Encerrar comanda</Button>
                <Button className="bg-white">Emitir recibo</Button>
              </div>
            </div>
          </div>
        ) : <div className="text-sm text-slate-500">Selecione uma comanda para continuar.</div>}
      </Card>
    </div>
  );
}

function aertasFirst(arr){
  return arr.length ? arr[0].id : null;
}

function Relatorios({ comandas, taxaServico, aplicaTaxaAuto }){
  const fechadas = comandas.filter((c)=> c.status === 'fechada');
  const total = fechadas.reduce((acc,c)=> acc + totalComanda(c, taxaServico, aplicaTaxaAuto), 0);
  const ticket = fechadas.length ? total/fechadas.length : 0;
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Faturamento (hoje)" value={currency(total)} />
        <Stat label="Comandas fechadas" value={fechadas.length} />
        <Stat label="Ticket médio" value={currency(ticket)} />
        <Stat label="Taxa de serviço" value={`${taxaServico}%`} />
      </div>
      <Card title="Por forma de pagamento">
        <div className="text-sm text-slate-600">(demo) PIX R$ 1.234 • Cartão R$ 2.345 • Dinheiro R$ 567</div>
      </Card>
      <Card title="Por garçom">
        <table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="py-2">Garçom</th><th>Mesas</th><th>Valor</th><th>Ticket</th></tr></thead><tbody>
          <tr className="border-t"><td>João</td><td>5</td><td>R$ 1.980</td><td>R$ 396</td></tr>
          <tr className="border-t"><td>Maria</td><td>4</td><td>R$ 1.240</td><td>R$ 310</td></tr>
        </tbody></table>
      </Card>
    </div>
  );
}

const Stat = ({ label, value }) => (
  <div className="rounded-2xl border bg-white p-4"><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-xl font-semibold">{value}</div></div>
);

function ClienteQRDemo({ catalogo }){
  const [temComanda, setTemComanda] = useState(false);
  const [itens, setItens] = useState([]);
  const add = (p)=> setItens([...itens, { ...p, quantidade: 1 }]);
  const total = itens.reduce((a,i)=> a+i.preco*i.quantidade, 0);
  return (
    <div className="grid place-items-center">
      <div className="h-[700px] w-[380px] rounded-[42px] border-8 border-black bg-white shadow-2xl">
        <div className="rounded-t-[34px] bg-indigo-600 p-4 text-white">
          <div className="text-sm">Mesa 07</div>
          <div className="text-lg font-semibold">{temComanda? 'Menu' : 'Abrir comanda'}</div>
        </div>
        <div className="p-4">
          {!temComanda ? (
            <div className="grid gap-3">
              <p className="text-sm text-slate-600">Abra sua comanda para pedir pelo celular.</p>
              <Button className="bg-indigo-600 text-white w-full" onClick={()=>setTemComanda(true)}>Abrir comanda</Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <input className="w-full rounded-xl border px-3 py-2 text-sm" placeholder="Buscar item" />
              <div className="grid gap-2">
                {catalogo.map((p)=> (
                  <div key={p.id} className="flex items-center justify-between rounded-2xl border bg-white p-3">
                    <div>
                      <div className="text-sm font-medium">{p.nome}</div>
                      <div className="text-xs text-slate-500">{p.estacao}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">{currency(p.preco)}</div>
                      <Button className="mt-1 bg-white text-xs" onClick={()=>add(p)}>Adicionar</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="fixed bottom-6 left-1/2 w-[340px] -translate-x-1/2">
          <Button className="w-full bg-black text-white justify-between">
            <span>Ver Comanda</span>
            <span>{itens.length} itens · {currency(total)}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
