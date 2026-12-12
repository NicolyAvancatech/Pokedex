import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import "./App.css";

type Pagina = "inicio" | "pokemons" | "favoritos" | "sobre";
type Tema = "morango" | "menta" | "lavanda" | "ceu" | "pessego";
type NomeIcone =
  | "casa"
  | "bola"
  | "coracao"
  | "info"
  | "busca"
  | "fechar"
  | "brilho"
  | "esquerda"
  | "direita";

interface Pokemon {
  id: number;
  name: string;
  sprites: {
    front_default: string;
    front_shiny: string;
    other?: {
      "official-artwork"?: {
        front_default: string;
        front_shiny: string;
      };
    };
  };
  types: { type: { name: string } }[];
  height: number;
  weight: number;
  stats: { base_stat: number; stat: { name: string } }[];
}

const API = "https://pokeapi.co/api/v2/pokemon";
const API_ESPECIE = "https://pokeapi.co/api/v2/pokemon-species";
const ARTE_OFICIAL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";
const TOTAL = 1025; // Pokédex nacional (1ª a 9ª geração)
const POR_PAGINA = 72;
const CHAVE_FAVORITOS = "pokemon-favoritos";
const CHAVE_NOME = "pokedex-nome";
const CHAVE_TEMA = "pokedex-tema";

const TEMAS: { id: Tema; nome: string; cor: string }[] = [
  { id: "morango", nome: "Morango", cor: "#ff8fab" },
  { id: "menta", nome: "Menta", cor: "#6fcfa5" },
  { id: "lavanda", nome: "Lavanda", cor: "#b69cf0" },
  { id: "ceu", nome: "Céu", cor: "#7cc4f0" },
  { id: "pessego", nome: "Pêssego", cor: "#ffb085" },
];

const ITENS_NAV: { id: Pagina; rotulo: string; icone: NomeIcone }[] = [
  { id: "inicio", rotulo: "Início", icone: "casa" },
  { id: "pokemons", rotulo: "Pokémons", icone: "bola" },
  { id: "favoritos", rotulo: "Favoritos", icone: "coracao" },
  { id: "sobre", rotulo: "Sobre", icone: "info" },
];

const nomesTipos: Record<string, string> = {
  normal: "Normal", fire: "Fogo", water: "Água",
  electric: "Elétrico", grass: "Planta", ice: "Gelo",
  fighting: "Lutador", poison: "Veneno", ground: "Terra",
  flying: "Voador", psychic: "Psíquico", bug: "Inseto",
  rock: "Pedra", ghost: "Fantasma", dragon: "Dragão",
  dark: "Sombrio", steel: "Aço", fairy: "Fada",
};

// fundo = tom bem claro, cor = tom pastel principal, escuro = textos de apoio
const coresTipos: Record<string, { fundo: string; cor: string; escuro: string }> = {
  normal: { fundo: "#f4efe9", cor: "#c9c0b4", escuro: "#7a6f63" },
  fire: { fundo: "#ffeadf", cor: "#ff9e7d", escuro: "#b9472a" },
  water: { fundo: "#e6f3ff", cor: "#7fbcf0", escuro: "#2d6aa3" },
  electric: { fundo: "#fff7d6", cor: "#f7d55a", escuro: "#8a6a00" },
  grass: { fundo: "#eaf8e6", cor: "#8fd08a", escuro: "#3c7f3a" },
  ice: { fundo: "#e6fbfb", cor: "#8fdcdc", escuro: "#2e7f8a" },
  fighting: { fundo: "#ffe8e5", cor: "#e58a82", escuro: "#9a3030" },
  poison: { fundo: "#f6e8fb", cor: "#c391da", escuro: "#6f3a8a" },
  ground: { fundo: "#faf0df", cor: "#e0b97c", escuro: "#8a5f2c" },
  flying: { fundo: "#ecf0ff", cor: "#a9b9f0", escuro: "#4a5ca8" },
  psychic: { fundo: "#ffe8f2", cor: "#f49cc2", escuro: "#a23f74" },
  bug: { fundo: "#f2f8df", cor: "#b5d05f", escuro: "#5f7a1c" },
  rock: { fundo: "#f6f0df", cor: "#cdb98a", escuro: "#7a6738" },
  ghost: { fundo: "#efeaff", cor: "#b0a0e6", escuro: "#54448f" },
  dragon: { fundo: "#ece8ff", cor: "#9a86ec", escuro: "#4635a0" },
  dark: { fundo: "#ece9ef", cor: "#9d96aa", escuro: "#4d4659" },
  steel: { fundo: "#eaf1f4", cor: "#b3c5d0", escuro: "#54707f" },
  fairy: { fundo: "#ffeaf4", cor: "#f4aacb", escuro: "#a8486f" },
};

const nomesStats: Record<string, string> = {
  hp: "PS",
  attack: "Ataque",
  defense: "Defesa",
  "special-attack": "Ataque esp.",
  "special-defense": "Defesa esp.",
  speed: "Velocidade",
};

interface Resumo {
  id: number;
  name: string;
  types: string[];
}

interface Evolucao {
  id: number;
  nome: string;
  nivel: number | null;
}

interface NoEvolucao {
  species: { name: string; url: string };
  evolution_details: { min_level: number | null }[];
  evolves_to: NoEvolucao[];
}

// Cada item da lista é uma etapa da evolução (Eevee tem várias opções na mesma etapa).
const cacheEvolucoes = new Map<number, Evolucao[][] | null>();

function idDaEspecie(url: string) {
  return Number(url.split("/").filter(Boolean).pop());
}

function achatarEvolucoes(raiz: NoEvolucao): Evolucao[][] {
  const etapas: Evolucao[][] = [];
  let nivelAtual: NoEvolucao[] = [raiz];
  while (nivelAtual.length > 0) {
    etapas.push(
      nivelAtual.map((no) => ({
        id: idDaEspecie(no.species.url),
        nome: no.species.name,
        nivel: no.evolution_details[0]?.min_level ?? null,
      }))
    );
    nivelAtual = nivelAtual.flatMap((no) => no.evolves_to);
  }
  return etapas;
}

/* ---------- utilitários ---------- */

function lerLocal<T>(chave: string, padrao: T): T {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

function salvarLocal(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* armazenamento indisponível: a Pokédex continua funcionando */
  }
}

function estiloTipo(tipo: string): CSSProperties {
  const c = coresTipos[tipo] ?? coresTipos.normal;
  return {
    "--t-fundo": c.fundo,
    "--t-cor": c.cor,
    "--t-escuro": c.escuro,
  } as CSSProperties;
}

function numero(id: number) {
  return String(id).padStart(3, "0");
}

function formatarNome(nome: string) {
  return nome.replace(/-/g, " ");
}

function formatarMedida(valor: number) {
  return (valor / 10).toLocaleString("pt-BR");
}

function arte(p: Pokemon, shiny = false) {
  const oficial = p.sprites.other?.["official-artwork"];
  return shiny
    ? oficial?.front_shiny || p.sprites.front_shiny || p.sprites.front_default
    : oficial?.front_default || p.sprites.front_default;
}

async function buscarPorId(id: number): Promise<Pokemon | null> {
  try {
    const resp = await fetch(`${API}/${id}`);
    return resp.ok ? ((await resp.json()) as Pokemon) : null;
  } catch {
    return null;
  }
}

/* ---------- peças visuais ---------- */

function Icone({ nome, cheio = false }: { nome: NomeIcone; cheio?: boolean }) {
  const formas: Record<NomeIcone, ReactNode> = {
    casa: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
    bola: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h5.5M15.5 12H21" />
        <circle cx="12" cy="12" r="3.2" />
      </>
    ),
    coracao: (
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    busca: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4 4" />
      </>
    ),
    fechar: <path d="M6 6l12 12M18 6L6 18" />,
    brilho: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
    esquerda: <path d="M15 5l-7 7 7 7" />,
    direita: <path d="M9 5l7 7-7 7" />,
  };

  return (
    <svg
      className={cheio ? "icone cheio" : "icone"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {formas[nome]}
    </svg>
  );
}

function Pokebola({ grande = false }: { grande?: boolean }) {
  return (
    <div className={grande ? "bola bola-grande" : "bola"} aria-hidden="true">
      <span className="bola-botao" />
    </div>
  );
}

function Etiqueta({ tipo }: { tipo: string }) {
  return (
    <span className="etiqueta" style={estiloTipo(tipo)}>
      {nomesTipos[tipo] ?? tipo}
    </span>
  );
}

function Cartao({
  p,
  favorito,
  aoAbrir,
  aoFavoritar,
}: {
  p: Resumo;
  favorito: boolean;
  aoAbrir: (id: number) => void;
  aoFavoritar: (id: number) => void;
}) {
  const nome = formatarNome(p.name);

  return (
    <li className="cartao" style={estiloTipo(p.types[0] ?? "normal")}>
      <button className="cartao-abrir" onClick={() => aoAbrir(p.id)}>
        <span className="cartao-num">#{numero(p.id)}</span>
        <img src={`${ARTE_OFICIAL}/${p.id}.png`} alt="" loading="lazy" />
        <strong className="cartao-nome">{nome}</strong>
        <span className="cartao-tipos">
          {p.types.map((t) => (
            <Etiqueta key={t} tipo={t} />
          ))}
        </span>
        <span className="so-leitor">Ver detalhes de {nome}</span>
      </button>
      <button
        className={favorito ? "cartao-coracao ativo" : "cartao-coracao"}
        onClick={() => aoFavoritar(p.id)}
        aria-pressed={favorito}
        aria-label={
          favorito ? `Remover ${nome} dos favoritos` : `Favoritar ${nome}`
        }
      >
        <Icone nome="coracao" cheio={favorito} />
      </button>
    </li>
  );
}

function Evolucoes({
  p,
  aoAbrir,
}: {
  p: Pokemon;
  aoAbrir: (id: number) => void;
}) {
  const [, atualizar] = useState(0);

  useEffect(() => {
    if (cacheEvolucoes.has(p.id)) return;
    let cancelado = false;

    async function carregar() {
      try {
        const rEspecie = await fetch(`${API_ESPECIE}/${p.id}`);
        if (!rEspecie.ok) throw new Error("espécie");
        const especie: { evolution_chain: { url: string } } =
          await rEspecie.json();
        const rCadeia = await fetch(especie.evolution_chain.url);
        if (!rCadeia.ok) throw new Error("cadeia");
        const cadeia: { chain: NoEvolucao } = await rCadeia.json();
        cacheEvolucoes.set(p.id, achatarEvolucoes(cadeia.chain));
      } catch {
        cacheEvolucoes.set(p.id, null);
      }
      if (!cancelado) atualizar((n) => n + 1);
    }

    carregar();
    return () => {
      cancelado = true;
    };
  }, [p.id]);

  const etapas = cacheEvolucoes.get(p.id);

  return (
    <section className="evolucoes" aria-label="Evoluções">
      <h3>Evoluções</h3>
      {etapas === undefined ? (
        <p className="evo-aviso">Carregando evoluções…</p>
      ) : etapas === null ? (
        <p className="evo-aviso">Não foi possível carregar as evoluções.</p>
      ) : etapas.length === 1 ? (
        <p className="evo-aviso">Este Pokémon não evolui.</p>
      ) : (
        <div className="evo">
          {etapas.map((etapa, i) => (
            <div className="evo-passo" key={i}>
              {i > 0 && (
                <span className="evo-seta">
                  <Icone nome="direita" />
                </span>
              )}
              <div className="evo-etapa">
                {etapa.map((e) => (
                  <button
                    key={e.id}
                    className={e.id === p.id ? "evo-item atual" : "evo-item"}
                    aria-current={e.id === p.id ? "true" : undefined}
                    onClick={() => aoAbrir(e.id)}
                  >
                    <img src={`${ARTE_OFICIAL}/${e.id}.png`} alt="" loading="lazy" />
                    <strong>{formatarNome(e.nome)}</strong>
                    {i > 0 && e.nivel !== null && <small>Nv. {e.nivel}</small>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Detalhe({
  p,
  favorito,
  podeNavegar,
  aoFechar,
  aoNavegar,
  aoFavoritar,
  aoAbrirId,
}: {
  p: Pokemon;
  favorito: boolean;
  podeNavegar: boolean;
  aoAbrirId: (id: number) => void;
  aoFechar: () => void;
  aoNavegar: (direcao: number) => void;
  aoFavoritar: (id: number) => void;
}) {
  const [shinyId, setShinyId] = useState<number | null>(null);
  const shiny = shinyId === p.id;
  const botaoFechar = useRef<HTMLButtonElement>(null);
  const nome = formatarNome(p.name);
  const tipoPrincipal = p.types[0]?.type.name ?? "normal";

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botaoFechar.current?.focus();
    return () => {
      document.body.style.overflow = anterior;
    };
  }, []);

  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") aoFechar();
      if (e.key === "ArrowLeft") aoNavegar(-1);
      if (e.key === "ArrowRight") aoNavegar(1);
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aoFechar, aoNavegar]);

  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <article
        className="detalhe"
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes de ${nome}`}
        style={estiloTipo(tipoPrincipal)}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={botaoFechar}
          className="fechar"
          onClick={aoFechar}
          aria-label="Fechar"
        >
          <Icone nome="fechar" />
        </button>

        <div className="detalhe-topo">
          <span className="detalhe-num">#{numero(p.id)}</span>
          <div className="halo" />
          <img src={arte(p, shiny)} alt={shiny ? `${nome} shiny` : nome} />
          <button
            className="botao-shiny"
            onClick={() => setShinyId(shiny ? null : p.id)}
            aria-pressed={shiny}
          >
            <Icone nome="brilho" cheio={shiny} />
            {shiny ? "Ver versão normal" : "Ver versão shiny"}
          </button>
        </div>

        <div className="detalhe-corpo">
          <div>
            <h2>{nome}</h2>
            <div className="detalhe-tipos">
              {p.types.map((t) => (
                <Etiqueta key={t.type.name} tipo={t.type.name} />
              ))}
            </div>
          </div>

          <div className="medidas">
            <div className="medida">
              <small>Altura</small>
              <strong>{formatarMedida(p.height)} m</strong>
            </div>
            <div className="medida">
              <small>Peso</small>
              <strong>{formatarMedida(p.weight)} kg</strong>
            </div>
          </div>

          <div className="stats" key={p.id}>
            {p.stats.map((s) => (
              <div className="stat" key={s.stat.name}>
                <span>{nomesStats[s.stat.name] ?? s.stat.name}</span>
                <div className="stat-barra" aria-hidden="true">
                  <i
                    style={{
                      width: `${(Math.min(s.base_stat, 160) / 160) * 100}%`,
                    }}
                  />
                </div>
                <strong>{s.base_stat}</strong>
              </div>
            ))}
          </div>

          <div className="rodape-detalhe">
            <button
              className="botao-redondo"
              onClick={() => aoNavegar(-1)}
              disabled={!podeNavegar}
              aria-label="Pokémon anterior"
            >
              <Icone nome="esquerda" />
            </button>
            <button
              className={favorito ? "botao-fav ativo" : "botao-fav"}
              onClick={() => aoFavoritar(p.id)}
              aria-pressed={favorito}
            >
              <Icone nome="coracao" cheio={favorito} />
              {favorito ? "Nos favoritos" : "Favoritar"}
            </button>
            <button
              className="botao-redondo"
              onClick={() => aoNavegar(1)}
              disabled={!podeNavegar}
              aria-label="Próximo Pokémon"
            >
              <Icone nome="direita" />
            </button>
          </div>
        </div>

        <Evolucoes p={p} aoAbrir={aoAbrirId} />
      </article>
    </div>
  );
}

function Creditos({ aoFechar }: { aoFechar: () => void }) {
  const botaoFechar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botaoFechar.current?.focus();
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") aoFechar();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", aoTeclar);
    };
  }, [aoFechar]);

  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <article
        className="creditos"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-creditos"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={botaoFechar}
          className="fechar"
          onClick={aoFechar}
          aria-label="Fechar"
        >
          <Icone nome="fechar" />
        </button>

        <h2 id="titulo-creditos">Créditos e direitos autorais</h2>

        <h3>Este site</h3>
        <p>
          O código e o visual desta Pokédex são © 2026. Todos os direitos
          reservados.
        </p>

        <h3>Pokémon</h3>
        <p>
          Pokémon e os nomes dos personagens são marcas registradas da
          Nintendo, Creatures Inc. e GAME FREAK inc. Imagens e artes oficiais
          pertencem aos seus respectivos donos. Este é um projeto de fã, sem
          fins comerciais e sem ligação oficial com essas empresas.
        </p>

        <h3>Dados e imagens</h3>
        <p>
          Informações e imagens vêm da PokéAPI (pokeapi.co), um serviço
          gratuito mantido pela comunidade.
        </p>

        <h3>Fontes</h3>
        <p>
          Fredoka e Nunito, distribuídas pelo Google Fonts sob a licença SIL
          Open Font License.
        </p>
      </article>
    </div>
  );
}

/* ---------- aplicativo ---------- */

function App() {
  const [pagina, setPagina] = useState<Pagina>("inicio");
  const [catalogo, setCatalogo] = useState<Resumo[]>([]);
  const [detalhes, setDetalhes] = useState<Pokemon[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [tentativa, setTentativa] = useState(0);

  const [favoritos, setFavoritos] = useState<number[]>(() => {
    const salvos = lerLocal<unknown>(CHAVE_FAVORITOS, []);
    return Array.isArray(salvos)
      ? salvos.filter((n): n is number => typeof n === "number")
      : [];
  });
  const [nomeTreinador, setNomeTreinador] = useState<string>(() => {
    const salvo = lerLocal<unknown>(CHAVE_NOME, "");
    return typeof salvo === "string" ? salvo : "";
  });
  const [tema, setTema] = useState<Tema>(() => {
    const salvo = lerLocal<unknown>(CHAVE_TEMA, "morango");
    return TEMAS.find((t) => t.id === salvo)?.id ?? "morango";
  });

  const [pesquisa, setPesquisa] = useState("");
  const [tipo, setTipo] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);
  const [aberto, setAberto] = useState<Pokemon | null>(null);
  const [mostrarCreditos, setMostrarCreditos] = useState(false);

  useEffect(() => salvarLocal(CHAVE_FAVORITOS, favoritos), [favoritos]);
  useEffect(() => salvarLocal(CHAVE_NOME, nomeTreinador), [nomeTreinador]);
  useEffect(() => salvarLocal(CHAVE_TEMA, tema), [tema]);

  // Carrega o catálogo completo: 1 lista de nomes + 1 consulta por tipo (18),
  // em vez de abrir os mais de mil Pokémons um a um.
  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      try {
        const resp = await fetch(`${API}?limit=${TOTAL}`);
        if (!resp.ok) throw new Error("falha na lista");
        const dados: { results: { name: string; url: string }[] } =
          await resp.json();

        const porTipo = await Promise.all(
          Object.keys(nomesTipos).map(async (nomeTipo) => {
            const r = await fetch(`https://pokeapi.co/api/v2/type/${nomeTipo}`);
            if (!r.ok) throw new Error("falha no tipo");
            const d: {
              pokemon: { slot: number; pokemon: { url: string } }[];
            } = await r.json();
            return { nomeTipo, itens: d.pokemon };
          })
        );

        const tiposDe = new Map<number, { slot: number; tipo: string }[]>();
        porTipo.forEach(({ nomeTipo, itens }) =>
          itens.forEach(({ slot, pokemon }) => {
            const id = idDaEspecie(pokemon.url);
            tiposDe.set(id, [
              ...(tiposDe.get(id) ?? []),
              { slot, tipo: nomeTipo },
            ]);
          })
        );

        const lista: Resumo[] = dados.results.map((item) => {
          const id = idDaEspecie(item.url);
          const tipos = (tiposDe.get(id) ?? [])
            .sort((x, y) => x.slot - y.slot)
            .map((t) => t.tipo);
          return {
            id,
            name: item.name,
            types: tipos.length > 0 ? tipos : ["normal"],
          };
        });

        if (!cancelado) {
          setCatalogo(lista);
          setErroLista("");
        }
      } catch {
        if (!cancelado) {
          setErroLista(
            "Não foi possível carregar a Pokédex. Verifique sua conexão e tente de novo."
          );
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregar();
    return () => {
      cancelado = true;
    };
  }, [tentativa]);

  const catalogoPorId = useMemo(
    () => new Map(catalogo.map((p) => [p.id, p])),
    [catalogo]
  );

  const termo = pesquisa.trim().toLowerCase().replace(/^#/, "");

  const lista = useMemo(
    () =>
      catalogo.filter((p) => {
        if (tipo && !p.types.includes(tipo)) return false;
        if (!termo) return true;
        return /^\d+$/.test(termo)
          ? p.id === Number(termo)
          : p.name.includes(termo);
      }),
    [catalogo, tipo, termo]
  );

  const favoritosLista = useMemo(
    () =>
      favoritos
        .map((id) => catalogoPorId.get(id))
        .filter((p): p is Resumo => p !== undefined),
    [favoritos, catalogoPorId]
  );

  const sequencia = pagina === "favoritos" ? favoritosLista : lista;
  const podeNavegar =
    sequencia.length > 1 &&
    aberto !== null &&
    sequencia.some((p) => p.id === aberto.id);

  // Abre o card; os detalhes completos são buscados só quando necessário.
  async function abrirPorId(id: number) {
    const guardado = detalhes.find((p) => p.id === id);
    if (guardado) {
      setAberto(guardado);
      return;
    }
    const encontrado = await buscarPorId(id);
    if (!encontrado) return;
    setDetalhes((a) =>
      a.some((x) => x.id === encontrado.id) ? a : [...a, encontrado]
    );
    setAberto(encontrado);
  }

  function navegar(direcao: number) {
    if (!aberto || sequencia.length < 2) return;
    const i = sequencia.findIndex((p) => p.id === aberto.id);
    if (i < 0) return;
    abrirPorId(sequencia[(i + direcao + sequencia.length) % sequencia.length].id);
  }

  const fecharDetalhe = useCallback(() => setAberto(null), []);

  const alternarFavorito = useCallback((id: number) => {
    setFavoritos((atual) =>
      atual.includes(id) ? atual.filter((i) => i !== id) : [...atual, id]
    );
  }, []);

  function irPara(destino: Pagina) {
    setPagina(destino);
    setAberto(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function mudarPesquisa(valor: string) {
    setPesquisa(valor);
    setLimite(POR_PAGINA);
  }

  function mudarTipo(valor: string) {
    setTipo(valor);
    setLimite(POR_PAGINA);
  }

  function limparFiltros() {
    mudarPesquisa("");
    mudarTipo("");
  }

  function tentarNovamente() {
    setCarregando(true);
    setErroLista("");
    setTentativa((t) => t + 1);
  }

  function enviarBusca(e: FormEvent) {
    e.preventDefault();
    if (lista.length === 1) abrirPorId(lista[0].id);
  }

  const nomeExibido = nomeTreinador.trim() || "treinador";

  return (
    <div
      className={pagina === "inicio" ? "app sem-nav" : "app"}
      data-tema={tema}
    >
      <header className="topo">
        <button
          className="logo"
          onClick={() => irPara("inicio")}
          aria-label="Pokédex, ir para o início"
        >
          <Pokebola />
          <span>Pokédex</span>
        </button>

        {pagina !== "inicio" && (
        <nav className="nav" aria-label="Principal">
          {ITENS_NAV.map((item) => (
            <button
              key={item.id}
              className={pagina === item.id ? "nav-item ativo" : "nav-item"}
              aria-current={pagina === item.id ? "page" : undefined}
              onClick={() => irPara(item.id)}
            >
              <Icone nome={item.icone} />
              <span>{item.rotulo}</span>
              {item.id === "favoritos" && favoritos.length > 0 && (
                <b className="selo">{favoritos.length}</b>
              )}
            </button>
          ))}
        </nav>
        )}

        <div className="temas" role="group" aria-label="Cor do tema">
          {TEMAS.map((t) => (
            <button
              key={t.id}
              className="tema-bolinha"
              style={{ background: t.cor }}
              aria-pressed={tema === t.id}
              aria-label={`Tema ${t.nome}`}
              title={t.nome}
              onClick={() => setTema(t.id)}
            />
          ))}
        </div>
      </header>

      <main className="conteudo">
        {pagina === "inicio" && (
          <section className="inicio">
              <label className="campo-nome">
                Seu nome de treinador
                <input
                  value={nomeTreinador}
                  onChange={(e) => setNomeTreinador(e.target.value)}
                  maxLength={20}
                  placeholder="Como podemos te chamar?"
                  autoComplete="nickname"
                />
              </label>

            <div className="bola-palco">
              <Pokebola grande />
              <span className="brilho-deco b1"><Icone nome="brilho" cheio /></span>
              <span className="brilho-deco b2"><Icone nome="brilho" cheio /></span>
              <span className="brilho-deco b3"><Icone nome="brilho" cheio /></span>
            </div>

            <div className="inicio-texto">
              <h1>Oi, {nomeExibido}! Que Pokémon vamos conhecer hoje?</h1>
              <p className="lead">
                Pesquise pelo nome, filtre por tipo e guarde seus favoritos.
                São mais de mil Pokémons, de todas as gerações, em um só lugar.
              </p>

              <div className="acoes">
                <button
                  className="botao botao-primario"
                  onClick={() => irPara("pokemons")}
                >
                  Explorar Pokémons
                </button>
              </div>
            </div>
          </section>
        )}

        {pagina === "pokemons" && (
          <section>
            <div className="cabecalho-pagina">
              <h1>Pokémons</h1>
              <p>
                {carregando
                  ? "Carregando a Pokédex…"
                  : `${lista.length} ${lista.length === 1 ? "Pokémon" : "Pokémons"} no catálogo`}
              </p>
            </div>

            <form className="busca" onSubmit={enviarBusca} role="search">
              <Icone nome="busca" />
              <input
                type="search"
                value={pesquisa}
                onChange={(e) => mudarPesquisa(e.target.value)}
                placeholder="Nome ou número, ex.: pikachu ou 25"
                aria-label="Pesquisar Pokémon"
              />
              <button type="submit">Buscar</button>
            </form>

            <div className="chips" role="group" aria-label="Filtrar por tipo">
              <button
                className={tipo === "" ? "chip chip-todos ativo" : "chip chip-todos"}
                aria-pressed={tipo === ""}
                onClick={() => mudarTipo("")}
              >
                Todos
              </button>
              {Object.keys(nomesTipos).map((t) => (
                <button
                  key={t}
                  className={tipo === t ? "chip ativo" : "chip"}
                  style={estiloTipo(t)}
                  aria-pressed={tipo === t}
                  onClick={() => mudarTipo(tipo === t ? "" : t)}
                >
                  {nomesTipos[t]}
                </button>
              ))}
            </div>

            {erroLista ? (
              <div className="vazio" role="alert">
                <h2>Ops, a Pokédex não abriu</h2>
                <p>{erroLista}</p>
                <button className="botao botao-primario" onClick={tentarNovamente}>
                  Tentar de novo
                </button>
              </div>
            ) : carregando ? (
              <ul className="grade" aria-busy="true" aria-label="Carregando">
                {Array.from({ length: 12 }, (_, i) => (
                  <li className="cartao esqueleto" key={i} />
                ))}
              </ul>
            ) : lista.length === 0 ? (
              <div className="vazio">
                <h2>Nenhum Pokémon por aqui</h2>
                <p>
                  Nada combina com esse filtro. Limpe a busca ou escolha outro
                  tipo.
                </p>
                <button className="botao botao-primario" onClick={limparFiltros}>
                  Limpar filtros
                </button>
              </div>
            ) : (
              <>
                <ul className="grade">
                  {lista.slice(0, limite).map((p) => (
                    <Cartao
                      key={p.id}
                      p={p}
                      favorito={favoritos.includes(p.id)}
                      aoAbrir={abrirPorId}
                      aoFavoritar={alternarFavorito}
                    />
                  ))}
                </ul>
                {lista.length > limite && (
                  <div className="ver-mais">
                    <button
                      className="botao botao-primario"
                      onClick={() => setLimite((l) => l + POR_PAGINA)}
                    >
                      Ver mais Pokémons
                    </button>
                    <p>
                      Mostrando {limite} de {lista.length}
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {pagina === "favoritos" && (
          <section>
            <div className="cabecalho-pagina">
              <h1>Meus favoritos</h1>
              <p>
                {favoritos.length === 0
                  ? "Os Pokémons que você favoritar aparecem aqui."
                  : `${favoritos.length} ${
                      favoritos.length === 1 ? "Pokémon salvo" : "Pokémons salvos"
                    } neste navegador.`}
              </p>
            </div>

            {favoritos.length === 0 ? (
              <div className="vazio">
                <h2>Nenhum favorito ainda</h2>
                <p>
                  Toque no coração de um Pokémon para guardá-lo na sua coleção.
                </p>
                <button
                  className="botao botao-primario"
                  onClick={() => irPara("pokemons")}
                >
                  Explorar Pokémons
                </button>
              </div>
            ) : (
              <ul className="grade">
                {favoritosLista.map((p) => (
                  <Cartao
                    key={p.id}
                    p={p}
                    favorito
                    aoAbrir={abrirPorId}
                    aoFavoritar={alternarFavorito}
                  />
                ))}
              </ul>
            )}
          </section>
        )}

        {pagina === "sobre" && (
          <section>
            <div className="cabecalho-pagina">
              <h1>Sobre a Pokédex</h1>
              <p>Um cantinho fofo para descobrir Pokémons.</p>
            </div>

            <div className="sobre">
              <Pokebola grande />
              <div>
                <h2>Seu guia no mundo Pokémon</h2>
                <p>
                  Esta Pokédex reúne os Pokémons de todas as gerações, com
                  tipos, medidas, estatísticas e evoluções. Os dados vêm da PokéAPI.
                </p>
                <p>
                  Para personalizar, escolha seu nome de treinador na página
                  inicial e troque a cor do tema pelas bolinhas no topo. Seus
                  favoritos e suas escolhas ficam salvos neste navegador.
                </p>
                <div className="tags">
                  <span>PokéAPI</span>
                  <span>React</span>
                  <span>TypeScript</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="rodape">
        <span>© 2026 Pokédex. Todos os direitos reservados.</span>
        <button
          className="botao-info"
          onClick={() => setMostrarCreditos(true)}
          aria-label="Créditos e direitos autorais"
          title="Créditos e direitos autorais"
        >
          <Icone nome="info" />
        </button>
      </footer>

      {mostrarCreditos && (
        <Creditos aoFechar={() => setMostrarCreditos(false)} />
      )}

      {aberto && (
        <Detalhe
          p={aberto}
          favorito={favoritos.includes(aberto.id)}
          podeNavegar={podeNavegar}
          aoFechar={fecharDetalhe}
          aoNavegar={navegar}
          aoFavoritar={alternarFavorito}
          aoAbrirId={abrirPorId}
        />
      )}
    </div>
  );
}

export default App;
