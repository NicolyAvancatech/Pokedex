
import { useEffect, useState } from "react";
import "./App.css";

interface Pokemon {
  id: number;
  name: string;
  sprites: {
    front_default: string;
    front_shiny: string;
    other: {
      "official-artwork": {
        front_default: string;
      };
    };
  };
  types: { type: { name: string } }[];
  height: number;
  weight: number;
  stats: {
    base_stat: number;
    stat: { name: string };
  }[];
}

interface PokemonLista {
  name: string;
  url: string;
}

type Pagina = "inicio" | "menu" | "pokemons" | "favoritos" | "sobre";

const nomesTipos: Record<string, string> = {
  normal: "Normal",
  fire: "Fogo",
  water: "Água",
  electric: "Elétrico",
  grass: "Planta",
  ice: "Gelo",
  fighting: "Lutador",
  poison: "Veneno",
  ground: "Terra",
  flying: "Voador",
  psychic: "Psíquico",
  bug: "Inseto",
  rock: "Pedra",
  ghost: "Fantasma",
  dragon: "Dragão",
  dark: "Sombrio",
  steel: "Aço",
  fairy: "Fada",
};

const coresTipos: Record<string, string> = {
  normal: "#aaa99a",
  fire: "#f08030",
  water: "#6890f0",
  electric: "#f8d030",
  grass: "#78c850",
  ice: "#98d8d8",
  fighting: "#c03028",
  poison: "#a040a0",
  ground: "#e0c068",
  flying: "#a890f0",
  psychic: "#f85888",
  bug: "#a8b820",
  rock: "#b8a038",
  ghost: "#705898",
  dragon: "#7038f8",
  dark: "#705848",
  steel: "#b8b8d0",
  fairy: "#ee99ac",
};

function App() {
  const [pagina, setPagina] = useState<Pagina>("inicio");

  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [listaPokemon, setListaPokemon] = useState<PokemonLista[]>([]);
  const [favoritos, setFavoritos] = useState<Pokemon[]>([]);

  const [pesquisa, setPesquisa] = useState("");
  const [tipoSelecionado, setTipoSelecionado] = useState("");
  const [indiceAtual, setIndiceAtual] = useState(0);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mostrarShiny, setMostrarShiny] = useState(false);

  async function buscarPokemon(nome: string) {
    if (!nome.trim()) return;

    try {
      setCarregando(true);
      setErro("");

      const resposta = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${nome.toLowerCase().trim()}`
      );

      if (!resposta.ok) {
        throw new Error("Pokémon não encontrado!");
      }

      const dados: Pokemon = await resposta.json();

      setPokemon(dados);
      setMostrarShiny(false);
    } catch {
      setErro("Pokémon não encontrado. Verifique o nome ou número!");
      setPokemon(null);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarLista() {
    try {
      setCarregando(true);

      const resposta = await fetch(
        "https://pokeapi.co/api/v2/pokemon?limit=151"
      );

      const dados = await resposta.json();

      setListaPokemon(dados.results);
      setIndiceAtual(0);

      if (dados.results.length > 0) {
        await buscarPokemon(dados.results[0].name);
      }
    } catch {
      setErro("Não foi possível carregar os Pokémon.");
    } finally {
      setCarregando(false);
    }
  }

  async function filtrarTipo(tipo: string) {
    setTipoSelecionado(tipo);

    if (!tipo) {
      await carregarLista();
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      const resposta = await fetch(
        `https://pokeapi.co/api/v2/type/${tipo}`
      );

      const dados = await resposta.json();

      const resultados = dados.pokemon
        .slice(0, 20)
        .map((item: { pokemon: PokemonLista }) => item.pokemon);

      setListaPokemon(resultados);

      if (resultados.length > 0) {
        setIndiceAtual(0);
        await buscarPokemon(resultados[0].name);
      } else {
        setPokemon(null);
        setErro("Nenhum Pokémon encontrado.");
      }
    } catch {
      setErro("Não foi possível filtrar os Pokémon.");
    } finally {
      setCarregando(false);
    }
  }

  async function navegarPokemon(direcao: number) {
    if (listaPokemon.length === 0) return;

    const novoIndice =
      (indiceAtual + direcao + listaPokemon.length) %
      listaPokemon.length;

    setIndiceAtual(novoIndice);
    await buscarPokemon(listaPokemon[novoIndice].name);
  }

  async function selecionarPokemon(nome: string) {
    const indice = listaPokemon.findIndex(
      (item) => item.name === nome
    );

    if (indice !== -1) {
      setIndiceAtual(indice);
    }

    await buscarPokemon(nome);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function pesquisarPokemon() {
    if (!pesquisa.trim()) {
      setErro("Digite o nome ou número de um Pokémon.");
      return;
    }

    buscarPokemon(pesquisa);
  }

  function alternarFavorito() {
    if (!pokemon) return;

    const jaExiste = favoritos.some(
      (item) => item.id === pokemon.id
    );

    const novaLista = jaExiste
      ? favoritos.filter((item) => item.id !== pokemon.id)
      : [...favoritos, pokemon];

    setFavoritos(novaLista);
    localStorage.setItem("favoritos", JSON.stringify(novaLista));
  }

  function removerFavorito(id: number) {
    const novaLista = favoritos.filter((item) => item.id !== id);

    setFavoritos(novaLista);
    localStorage.setItem("favoritos", JSON.stringify(novaLista));
  }

  function abrirPagina(novaPagina: Pagina) {
    setPagina(novaPagina);
    setErro("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function imagemLista(url: string) {
    const id = url.split("/").filter(Boolean).pop();

    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  }

  function imagemPokemon(item: Pokemon) {
    return mostrarShiny
      ? item.sprites.front_shiny
      : item.sprites.other["official-artwork"].front_default;
  }

  function estaFavoritado(id: number) {
    return favoritos.some((item) => item.id === id);
  }

  useEffect(() => {
    const salvos = localStorage.getItem("favoritos");

    if (salvos) {
      setFavoritos(JSON.parse(salvos));
    }

    carregarLista();
  }, []);

  return (
    <div className="app">

      {/* CABEÇALHO: SOMENTE INÍCIO */}
      <header className="topo">
        <div className="logo">
          <span></span> Pokédex
        </div>

        <button
          className={`botao-inicio ${pagina === "inicio" ? "ativo" : ""}`}
          onClick={() => abrirPagina("inicio")}
        >
          Início
        </button>
      </header>

      {/* TELA INICIAL */}
      {pagina === "inicio" && (
        <main className="tela-inicial">
          <div className="camada-escura">
            <div className="conteudo-inicial">
              <span className="texto-boas-vindas">
                BEM-VINDO AO MUNDO POKÉMON
              </span>

              <h1>POKÉDEX</h1>

              <button
                className="botao-aventura"
                onClick={() => abrirPagina("menu")}
              >
                Sua aventura começa aqui.
                <span> → </span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* TELA DE MENU */}
      {pagina === "menu" && (
        <main className="tela-menu">
          <div className="menu-conteudo">
            <span className="texto-boas-vindas">
              ESCOLHA SEU DESTINO
            </span>


            <p>O que deseja explorar hoje?</p>

            <div className="opcoes-menu">
              <button onClick={() => abrirPagina("pokemons")}>
                <span className="icone-menu"><img src="pokedex.svg" alt="pokedex" /></span>
                <span className="texto-opcao">
                  <strong>Pokemons</strong>
                  <small>Explore todos os Pokemon</small>
                </span>
                <span className="seta-menu">→</span>
              </button>

              <button onClick={() => abrirPagina("favoritos")}>
                <span className="icone-menu">♥</span>
                <span className="texto-opcao">
                  <strong>Favoritos</strong>
                  <small>Veja sua coleção especial</small>
                </span>
                <span className="seta-menu">→</span>
              </button>

              <button onClick={() => abrirPagina("sobre")}>
                <span className="icone-menu">✧</span>
                <span className="texto-opcao">
                  <strong>Sobre</strong>
                  <small>Conheça o projeto</small>
                </span>
                <span className="seta-menu">→</span>
              </button>
            </div>

            <button
              className="voltar-menu"
              onClick={() => abrirPagina("inicio")}
            >
              ← Voltar à tela inicial
            </button>
          </div>
        </main>
      )}

      {/* PÁGINA DOS POKÉMONS */}
      {pagina === "pokemons" && (
        <main className="pagina-conteudo">
          <button className="voltar" onClick={() => abrirPagina("menu")}>
            ← Voltar ao menu
          </button>

          <div className="titulo-pagina">
            <span> SUA ENCICLOPÉDIA POKEMON </span>
            <h1>Pokemons</h1>
            <p>Descubra informações sobre seus Pokemon favoritos.</p>
          </div>

          <div className="pesquisa-container">
            <input
              type="text"
              placeholder="Pesquise por nome ou número..."
              value={pesquisa}
              onChange={(e) => setPesquisa(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") pesquisarPokemon();
              }}
            />

            <button onClick={pesquisarPokemon}>Pesquisar</button>
          </div>

          <div className="filtro-tipos">
            <label>Filtrar por tipo:</label>

            <select
              value={tipoSelecionado}
              onChange={(e) => filtrarTipo(e.target.value)}
            >
              <option value="">Todos os tipos</option>

              {Object.entries(nomesTipos).map(([valor, nome]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </select>
          </div>

          {carregando && (
            <p className="mensagem">Carregando Pokémon...</p>
          )}

          {erro && <p className="erro">{erro}</p>}

          {pokemon && !carregando && (
            <section className="pokemon-destaque">
              <div className="pokemon-imagem">
                <span className="numero-pokemon">
                  #{String(pokemon.id).padStart(3, "0")}
                </span>

                <img src={imagemPokemon(pokemon)} alt={pokemon.name} />
              </div>

              <div className="pokemon-informacoes">
                <h2>{pokemon.name}</h2>

                <div className="tipos">
                  {pokemon.types.map((item) => (
                    <span
                      key={item.type.name}
                      style={{
                        backgroundColor: coresTipos[item.type.name],
                      }}
                    >
                      {nomesTipos[item.type.name]}
                    </span>
                  ))}
                </div>

                <div className="botoes-pokemon">
                  <button onClick={() => setMostrarShiny(!mostrarShiny)}>
                    ✨ {mostrarShiny ? "Normal" : "Shiny"}
                  </button>

                  <button
                    className={estaFavoritado(pokemon.id) ? "favoritado" : ""}
                    onClick={alternarFavorito}
                  >
                    {estaFavoritado(pokemon.id)
                      ? "♥ Favoritado"
                      : "♡ Favoritar"}
                  </button>
                </div>

                <div className="medidas">
                  <div>
                    <span>Altura</span>
                    <strong>{pokemon.height / 10} m</strong>
                  </div>

                  <div>
                    <span>Peso</span>
                    <strong>{pokemon.weight / 10} kg</strong>
                  </div>
                </div>

                <h3>Estatísticas</h3>

                <div className="estatisticas">
                  {pokemon.stats.map((stat) => (
                    <div className="stat" key={stat.stat.name}>
                      <div className="stat-titulo">
                        <span>{stat.stat.name.replace("-", " ")}</span>
                        <strong>{stat.base_stat}</strong>
                      </div>

                      <div className="barra">
                        <div
                          style={{
                            width: `${Math.min(
                              stat.base_stat / 2.55,
                              100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="navegar-pokemon">
                  <button onClick={() => navegarPokemon(-1)}>
                    ← Anterior
                  </button>

                  <button onClick={() => navegarPokemon(1)}>
                    Próximo →
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="colecao">
            <div className="titulo-secao">
              <h2>Explore os Pokémon</h2>
              <span>{listaPokemon.length} encontrados</span>
            </div>

            <div className="grid-pokemon">
              {listaPokemon.map((item) => (
                <button
                  className="card-pokemon"
                  key={item.name}
                  onClick={() => selecionarPokemon(item.name)}
                >
                  <img src={imagemLista(item.url)} alt={item.name} loading="lazy" />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* PÁGINA DE FAVORITOS */}
      {pagina === "favoritos" && (
        <main className="pagina-conteudo">
          <button className="voltar" onClick={() => abrirPagina("menu")}>
            ← Voltar ao menu
          </button>

          <div className="titulo-pagina">
            <span> SUA COLEÇÃO ESPECIAL </span>
            <h1>Favoritos ♥</h1>
            <p>Seus Pokémon favoritos estão guardados aqui.</p>
          </div>

          {favoritos.length === 0 ? (
            <div className="sem-favoritos">
              <span>♡</span>
              <h2>Nenhum favorito ainda!</h2>
              <p>
                Adicione Pokémon à sua coleção clicando no botão de favoritar.
              </p>

              <button onClick={() => abrirPagina("pokemons")}>
                Explorar Pokémon
              </button>
            </div>
          ) : (
            <div className="grid-pokemon">
              {favoritos.map((item) => (
                <div className="card-favorito" key={item.id}>
                  <button
                    className="card-pokemon"
                    onClick={() => {
                      abrirPagina("pokemons");
                      buscarPokemon(item.name);
                    }}
                  >
                    <img
                      src={item.sprites.other["official-artwork"].front_default}
                      alt={item.name}
                    />
                    <span>{item.name}</span>
                  </button>

                  <button
                    className="remover-favorito"
                    onClick={() => removerFavorito(item.id)}
                  >
                    ♥ Remover
                  </button>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {/* PÁGINA SOBRE */}
      {pagina === "sobre" && (
        <main className="pagina-conteudo">
          <button className="voltar" onClick={() => abrirPagina("menu")}>
            ← Voltar ao menu
          </button>

          <div className="titulo-pagina">
            <span> CONHEÇA O PROJETO </span>
            <h1>Sobre a Pokédex</h1>
          </div>

          <section className="sobre-card">
            <div className="sobre-icone"></div>

            <h2>Seu universo Pokémon!</h2>

            <p>
              Esta Pokédex foi desenvolvida para explorar o universo Pokémon
              de uma maneira interativa e divertida.
            </p>

            <p>
              Aqui você pode pesquisar Pokémon, consultar suas informações,
              descobrir seus tipos, visualizar estatísticas e montar sua
              própria lista de favoritos.
            </p>

            <div className="tecnologias">
              <span>React</span>
              <span>TypeScript</span>
              <span>CSS</span>
              <span>PokéAPI</span>
            </div>
          </section>
        </main>
      )}

      <footer className="rodape">
        <p>Pokédex</p>
      </footer>
    </div>
  );
}

export default App;
