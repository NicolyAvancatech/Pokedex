
import { useEffect, useState } from "react";
import "./App.css";

type Pagina = "inicio" | "menu" | "pokemons" | "favoritos" | "sobre";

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

const nomesTipos: Record<string, string> = {
  normal: "Normal", fire: "Fogo", water: "Água",
  electric: "Elétrico", grass: "Planta", ice: "Gelo",
  fighting: "Lutador", poison: "Veneno", ground: "Terra",
  flying: "Voador", psychic: "Psíquico", bug: "Inseto",
  rock: "Pedra", ghost: "Fantasma", dragon: "Dragão",
  dark: "Sombrio", steel: "Aço", fairy: "Fada",
};

const coresTipos: Record<string, string> = {
  normal: "#b8b1a8", fire: "#ed8a79", water: "#83b8e8",
  electric: "#e9c85f", grass: "#91c99a", ice: "#9edbd9",
  fighting: "#d88989", poison: "#bd91c9", ground: "#d8b58b",
  flying: "#a9b6e5", psychic: "#e69ab5", bug: "#a9c878",
  rock: "#b9aa83", ghost: "#9d91c9", dragon: "#9b8bd7",
  dark: "#8c8797", steel: "#aebbc4", fairy: "#e8a9c5",
};

function Pokebola({ pequena = false }: { pequena?: boolean }) {
  return (
    <div className={pequena ? "mini-pokebola" : "pokebola-grande"}>
      <span className="pokebola-centro" />
    </div>
  );
}

function App() {
  const [pagina, setPagina] = useState<Pagina>("inicio");
  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [listaPokemon, setListaPokemon] = useState<Pokemon[]>([]);
  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [pesquisa, setPesquisa] = useState("");
  const [tipoSelecionado, setTipoSelecionado] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mostrarShiny, setMostrarShiny] = useState(false);
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);

  useEffect(() => {
    const salvos = localStorage.getItem("pokemon-favoritos");

    if (salvos) {
      try {
        setFavoritos(JSON.parse(salvos));
      } catch {
        setFavoritos([]);
      }
    }

    carregarLista();
  }, []);

  async function buscarPokemon(nome: string) {
    if (!nome.trim()) return;

    setCarregando(true);
    setErro("");

    try {
      const resposta = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${nome.toLowerCase().trim()}`
      );

      if (!resposta.ok) throw new Error("Pokémon não encontrado!");

      const dados: Pokemon = await resposta.json();

      setPokemon(dados);
      setMostrarShiny(false);
      setMostrarDetalhes(true);
      setPagina("pokemons");

      // Centraliza a Pokédex depois que o Pokémon é carregado.
      setTimeout(() => {
        document.querySelector(".pokedex-aparelho")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 150);

    } catch {
      setErro("Não encontramos esse Pokémon. Tente outro nome ou número.");
    } finally {
      setCarregando(false);
    }
  }

  async function carregarLista() {
    try {
      const resposta = await fetch(
        "https://pokeapi.co/api/v2/pokemon?limit=151"
      );

      const dados = await resposta.json();

      const resultados = await Promise.all(
        dados.results.map(async (item: { url: string }) => {
          const res = await fetch(item.url);
          return res.json();
        })
      );

      setListaPokemon(resultados);

      if (resultados.length > 0) {
        setPokemon((atual) => atual || resultados[0]);
      }
    } catch {
      setErro("Não foi possível carregar os Pokémons.");
    }
  }

  async function filtrarTipo(tipo: string) {
    setTipoSelecionado(tipo);
    setErro("");

    if (!tipo) {
      carregarLista();
      return;
    }

    try {
      const resposta = await fetch(
        `https://pokeapi.co/api/v2/type/${tipo}`
      );

      const dados = await resposta.json();

      const resultados = await Promise.all(
        dados.pokemon.slice(0, 30).map(
          async (item: { pokemon: { url: string } }) => {
            const res = await fetch(item.pokemon.url);
            return res.json();
          }
        )
      );

      setListaPokemon(resultados);
    } catch {
      setErro("Não foi possível filtrar os Pokémons.");
    }
  }

  function navegarPokemon(direcao: number) {
    if (!listaPokemon.length || !pokemon) return;

    const indice = listaPokemon.findIndex((p) => p.id === pokemon.id);
    const indiceAtual = indice < 0 ? 0 : indice;
    const novoIndice =
      (indiceAtual + direcao + listaPokemon.length) % listaPokemon.length;

    setPokemon(listaPokemon[novoIndice]);
    setMostrarShiny(false);
  }

  function alternarFavorito() {
    if (!pokemon) return;

    const atualizados = favoritos.includes(pokemon.id)
      ? favoritos.filter((id) => id !== pokemon.id)
      : [...favoritos, pokemon.id];

    setFavoritos(atualizados);
    localStorage.setItem("pokemon-favoritos", JSON.stringify(atualizados));
  }

  function removerFavorito(id: number) {
    const atualizados = favoritos.filter((item) => item !== id);
    setFavoritos(atualizados);
    localStorage.setItem("pokemon-favoritos", JSON.stringify(atualizados));
  }

  function estaFavoritado(id: number) {
    return favoritos.includes(id);
  }

  function selecionarPokemon(nome: string) {
    setErro("");
    buscarPokemon(nome);
  }

  const imagemPokemon = (item: Pokemon) =>
    mostrarShiny
      ? item.sprites.other?.["official-artwork"]?.front_shiny ||
        item.sprites.front_shiny
      : item.sprites.other?.["official-artwork"]?.front_default ||
        item.sprites.front_default;

  const listaFavoritos = listaPokemon.filter((p) =>
    favoritos.includes(p.id)
  );

  const tiposDisponiveis = Object.keys(nomesTipos);

  return (
    <div className="app">
      <header className="topo">
        <button className="logo" onClick={() => setPagina("inicio")}>
          <Pokebola pequena />
          <span>
            Poké<span className="logo-destaque">dex</span>
          </span>
        </button>
      </header>

      <main>
        {pagina === "inicio" && (
          <section className="tela-inicial">
            <div className="inicio-decoracao decoracao-1" />
            <div className="inicio-decoracao decoracao-2" />

            <div className="inicio-conteudo">
              <div className="inicio-pokebola">
                <Pokebola />
              </div>

              <span className="inicio-etiqueta">SEU GUIA POKÉMON</span>

              <h1>
                Sua aventura
                <br />
                <span>começa aqui.</span>
              </h1>

              <p>
                Descubra novos Pokémons, conheça suas habilidades
                e monte sua própria coleção.
              </p>

              <button
                className="botao-aventura"
                onClick={() => setPagina("menu")}
              >
                Entrar na Pokédex <span>♡</span>
              </button>
            </div>

            <div className="inicio-rodape">
              UMA JORNADA CHEIA DE DESCOBERTAS
            </div>
          </section>
        )}

        {pagina === "menu" && (
          <section className="menu-pokedex">
            <div className="menu-lateral">
              <div className="menu-luzes">
                <span className="luz-azul" />
                <span className="luz-vermelha" />
                <span className="luz-amarela" />
                <span className="luz-verde" />
              </div>

              <div className="menu-tela">
                <div className="menu-ilustracao">
                  <Pokebola />
                </div>
                <h1>Olá, treinador!</h1>
                <p>O que vamos descobrir hoje?</p>
                <span className="tela-numero">NO. 001 — NO. 151</span>
              </div>

              <div className="menu-controles">
                <div className="controle-redondo" />
                <div className="controle-linhas">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>

            <div className="menu-opcoes">
              <span className="menu-sobretitulo">CENTRAL DE COMANDO</span>
              <h2>Escolha seu destino</h2>
              <p className="menu-descricao">
                Prepare-se para explorar o mundo Pokémon.
              </p>

              <button
                className="opcao-menu"
                onClick={() => setPagina("pokemons")}
              >
                <span className="opcao-icone icone-vermelho">✿</span>
                <span className="opcao-texto">
                  <strong>Pokémons</strong>
                  <small>Explore e descubra espécies</small>
                </span>
                <span className="opcao-seta">›</span>
              </button>

              <button
                className="opcao-menu"
                onClick={() => setPagina("favoritos")}
              >
                <span className="opcao-icone icone-rosa">♡</span>
                <span className="opcao-texto">
                  <strong>Favoritos</strong>
                  <small>Seus Pokémons preferidos</small>
                </span>
                <span className="opcao-seta">›</span>
              </button>

              <button
                className="opcao-menu"
                onClick={() => setPagina("sobre")}
              >
                <span className="opcao-icone icone-azul">✧</span>
                <span className="opcao-texto">
                  <strong>Sobre</strong>
                  <small>Conheça sua Pokédex</small>
                </span>
                <span className="opcao-seta">›</span>
              </button>

              <button
                className="botao-voltar"
                onClick={() => setPagina("inicio")}
              >
                <span>⌂</span>
                Voltar
              </button>

              <div className="menu-rodape">
                <span />
                POKÉDEX DIGITAL
                <span />
              </div>
            </div>
          </section>
        )}

        {pagina === "pokemons" && (
          <section className="pagina-pokedex">
            <div className="pagina-cabecalho">
              <div>
                <span className="mini-legenda">
                  ENCONTRE SEU PRÓXIMO COMPANHEIRO DE AVENTURA
                </span>
              </div>
              <button className="voltar" onClick={() => setPagina("menu")}>
                ← Voltar
              </button>
            </div>

            <div className="busca-area">
              <div className="campo-busca">
                <span>⌕</span>
                <input
                  value={pesquisa}
                  onChange={(e) => setPesquisa(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && buscarPokemon(pesquisa)
                  }
                  placeholder="Pesquise pelo nome ou número..."
                />
                <button onClick={() => buscarPokemon(pesquisa)}>
                  Buscar
                </button>
              </div>

              <select
                value={tipoSelecionado}
                onChange={(e) => filtrarTipo(e.target.value)}
              >
                <option value="">Todos os tipos</option>
                {tiposDisponiveis.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {nomesTipos[tipo]}
                  </option>
                ))}
              </select>
            </div>

            {erro && <p className="mensagem-erro">{erro}</p>}

            {carregando && (
              <p className="mensagem-carregando">
                Consultando a Pokédex...
              </p>
            )}

            {pokemon && (
              <div className="pokedex-aparelho">
                <div className="aparelho-cabecalho">
                  <div className="aparelho-luzes">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="aparelho-numero">
                    NO. {String(pokemon.id).padStart(3, "0")}
                  </span>
                </div>

                <div className="aparelho-corpo">
                  <div className="pokemon-visual">
                    <div className="visual-topo">
                      <span className="visual-codigo">
                        #{String(pokemon.id).padStart(3, "0")}
                      </span>
                    </div>

                    <div
                      className="pokemon-imagem-fundo"
                      style={{
                        background: `radial-gradient(circle, ${
                          coresTipos[pokemon.types[0]?.type.name] || "#f2d9d9"
                        }55, #fff8f7 72%)`,
                      }}
                    >
                      <div className="circulo-imagem" />
                      <img src={imagemPokemon(pokemon)} alt={pokemon.name} />
                    </div>

                    <div className="visual-rodape">
                      <span>IDENTIFICAÇÃO DE POKÉMON</span>
                      <span className="visual-indicador">● ● ●</span>
                    </div>
                  </div>

                  <div className="pokemon-informacoes">
                    <span className="pokemon-numero">
                      N° {String(pokemon.id).padStart(3, "0")}
                    </span>

                    <h2>{pokemon.name}</h2>

                    <div className="tipos-pokemon">
                      {pokemon.types.map((tipo) => (
                        <span
                          key={tipo.type.name}
                          style={{
                            background:
                              coresTipos[tipo.type.name] || "#ccc",
                          }}
                        >
                          {nomesTipos[tipo.type.name] || tipo.type.name}
                        </span>
                      ))}
                    </div>

                    <div className="info-divisor" />

                    <div className="medidas">
                      <div>
                        <small>ALTURA</small>
                        <strong>{pokemon.height / 10} m</strong>
                      </div>
                      <div>
                        <small>PESO</small>
                        <strong>{pokemon.weight / 10} kg</strong>
                      </div>
                    </div>

                    <div className="info-botoes">
                      <button
                        className="botao-favorito"
                        onClick={alternarFavorito}
                      >
                        {estaFavoritado(pokemon.id)
                          ? "♥ Favoritado"
                          : "♡ Favoritar"}
                      </button>

                      <button
                        className="botao-shiny"
                        onClick={() => setMostrarShiny(!mostrarShiny)}
                      >
                        ✧ {mostrarShiny ? "Normal" : "Shiny"}
                      </button>
                    </div>

                    <button
                      className="botao-detalhes"
                      onClick={() => setMostrarDetalhes(!mostrarDetalhes)}
                    >
                      {mostrarDetalhes
                        ? "Ocultar estatísticas"
                        : "Ver estatísticas"}
                      <span>{mostrarDetalhes ? "−" : "+"}</span>
                    </button>

                    {mostrarDetalhes && (
                      <div className="estatisticas">
                        {pokemon.stats.map((stat) => (
                          <div className="stat-linha" key={stat.stat.name}>
                            <span>{stat.stat.name.replace("-", " ")}</span>
                            <div className="stat-barra">
                              <div
                                style={{
                                  width: `${
                                    (Math.min(stat.base_stat, 150) / 150) *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                            <strong>{stat.base_stat}</strong>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="navegacao-pokemon">
                      <button onClick={() => navegarPokemon(-1)}>
                        ← Anterior
                      </button>
                      <button onClick={() => navegarPokemon(1)}>
                        Próximo →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="lista-titulo">
              <div>
                <span className="mini-legenda">CATÁLOGO</span>
                <h2>Explore os Pokémons</h2>
              </div>
              <span>{listaPokemon.length} encontrados</span>
            </div>

            <div className="grid-pokemon">
              {listaPokemon.map((item) => (
                <button
                  className={`card-pokemon ${
                    pokemon?.id === item.id ? "card-selecionado" : ""
                  }`}
                  key={item.id}
                  onClick={() => selecionarPokemon(item.name)}
                >
                  <span className="card-numero">
                    #{String(item.id).padStart(3, "0")}
                  </span>
                  <img
                    src={
                      item.sprites.other?.["official-artwork"]?.front_default ||
                      item.sprites.front_default
                    }
                    alt={item.name}
                  />
                  <strong>{item.name}</strong>
                  <span
                    className="card-tipo"
                    style={{
                      background:
                        coresTipos[item.types[0]?.type.name] || "#ddd",
                    }}
                  >
                    {nomesTipos[item.types[0]?.type.name] || "Pokémon"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {pagina === "favoritos" && (
          <section className="pagina-simples">
            <div className="pagina-cabecalho">
              <div>
                <span className="mini-legenda">SUA COLEÇÃO ESPECIAL</span>
                <h1>
                  Meus <span>favoritos</span> ♡
                </h1>
                <p>
                  Uma seleção dos Pokémons que conquistaram seu coração.
                </p>
              </div>
              <button className="voltar" onClick={() => setPagina("menu")}>
                ← Voltar
              </button>
            </div>

            {listaFavoritos.length === 0 ? (
              <div className="estado-vazio">
                <span>♡</span>
                <h2>Nenhum favorito ainda</h2>
                <p>
                  Explore a Pokédex e salve seus Pokémons preferidos!
                </p>
                <button onClick={() => setPagina("pokemons")}>
                  Explorar Pokémons
                </button>
              </div>
            ) : (
              <div className="grid-pokemon">
                {listaFavoritos.map((item) => (
                  <div
                    className="card-pokemon favorito-card"
                    key={item.id}
                  >
                    <button
                      className="remover-favorito"
                      onClick={() => removerFavorito(item.id)}
                    >
                      ♥
                    </button>
                    <span className="card-numero">
                      #{String(item.id).padStart(3, "0")}
                    </span>
                    <img
                      src={
                        item.sprites.other?.["official-artwork"]?.front_default ||
                        item.sprites.front_default
                      }
                      alt={item.name}
                    />
                    <strong>{item.name}</strong>
                    <button
                      className="card-abrir"
                      onClick={() => selecionarPokemon(item.name)}
                    >
                      Ver Pokémon
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {pagina === "sobre" && (
          <section className="pagina-simples sobre-pagina">
            <div className="pagina-cabecalho">
              <div>
                <span className="mini-legenda">CONHEÇA O PROJETO</span>
                <h1>
                  Sobre a <span>Pokédex</span>
                </h1>
                <p>Um pequeno universo de descobertas Pokémon.</p>
              </div>
              <button className="voltar" onClick={() => setPagina("menu")}>
                ← Voltar
              </button>
            </div>

            <div className="sobre-conteudo">
              <div className="sobre-bola">
                <Pokebola />
              </div>
              <div>
                <span className="mini-legenda">POKÉDEX DIGITAL</span>
                <h2>Seu guia no mundo Pokémon.</h2>
                <p>
                  Esta Pokédex foi criada para explorar o universo Pokémon
                  de maneira simples e divertida. Aqui você pode pesquisar
                  espécies, conhecer seus tipos, consultar estatísticas e
                  guardar seus Pokémons favoritos.
                </p>
                <div className="sobre-tags">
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
        <span>POKÉDEX</span>
        <span>FEITO COM ♡ PARA TREINADORES</span>
      </footer>
    </div>
  );
}

export default App;
