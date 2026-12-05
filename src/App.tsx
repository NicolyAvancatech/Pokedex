import { useEffect, useState } from "react";
import "./App.css";

interface Pokemon {
  id: number;
  name: string;
  sprites: {
    front_shiny: string | null;
    other: {
      "official-artwork": {
        front_default: string | null;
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
  electric: "#e6bd38",
  grass: "#78c850",
  ice: "#79caca",
  fighting: "#c03028",
  poison: "#a040a0",
  ground: "#c6a653",
  flying: "#a890f0",
  psychic: "#e66b91",
  bug: "#a8b820",
  rock: "#b8a038",
  ghost: "#705898",
  dragon: "#7038f8",
  dark: "#705848",
  steel: "#9292aa",
  fairy: "#df91a7",
};

const nomesStats: Record<string, string> = {
  hp: "Vida",
  attack: "Ataque",
  defense: "Defesa",
  "special-attack": "Atq. especial",
  "special-defense": "Def. especial",
  speed: "Velocidade",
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
        throw new Error("Pokémon não encontrado");
      }

      const dados: Pokemon = await resposta.json();

      setPokemon(dados);
      setMostrarShiny(false);
    } catch {
      setPokemon(null);
      setErro("Pokémon não encontrado. Confira o nome ou número digitado.");
    } finally {
      setCarregando(false);
    }
  }

  async function carregarLista() {
    try {
      setCarregando(true);
      setErro("");

      const resposta = await fetch(
        "https://pokeapi.co/api/v2/pokemon?limit=151"
      );

      if (!resposta.ok) throw new Error("Erro ao carregar");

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

      if (!resposta.ok) throw new Error("Erro ao filtrar");

      const dados = await resposta.json();

      const resultados: PokemonLista[] = dados.pokemon
        .slice(0, 20)
        .map((item: { pokemon: PokemonLista }) => item.pokemon);

      setListaPokemon(resultados);
      setIndiceAtual(0);

      if (resultados.length > 0) {
        await buscarPokemon(resultados[0].name);
      } else {
        setPokemon(null);
        setErro("Nenhum Pokémon encontrado para esse tipo.");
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

  async function pesquisarPokemon() {
    if (!pesquisa.trim()) {
      setErro("Digite o nome ou número de um Pokémon.");
      return;
    }

    await buscarPokemon(pesquisa);
  }

  function alternarFavorito() {
    if (!pokemon) return;

    const existe = favoritos.some((item) => item.id === pokemon.id);

    const novaLista = existe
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

  function selecionarFavorito(item: Pokemon) {
    setPokemon(item);
    setMostrarShiny(false);
    setPagina("pokemons");

    const indice = listaPokemon.findIndex(
      (pokemonLista) => pokemonLista.name === item.name
    );

    if (indice !== -1) setIndiceAtual(indice);
  }

  function estaFavoritado(id: number) {
    return favoritos.some((item) => item.id === id);
  }

  function imagemPokemon(item: Pokemon) {
    if (mostrarShiny && item.sprites.front_shiny) {
      return item.sprites.front_shiny;
    }

    return (
      item.sprites.other["official-artwork"].front_default ||
      item.sprites.front_shiny ||
      ""
    );
  }

  useEffect(() => {
    const salvos = localStorage.getItem("favoritos");

    if (salvos) {
      try {
        setFavoritos(JSON.parse(salvos));
      } catch {
        setFavoritos([]);
      }
    }

    carregarLista();
  }, []);

  return (
    <div className="app">

      {/* CABEÇALHO */}
      <header className="topo">
        <button className="logo" onClick={() => abrirPagina("inicio")}>
          <span>✿</span> Pokédex
        </button>

        <button
          className="botao-inicio"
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

              <p>Um mundo cheio de descobertas espera por você.</p>

              <button
                className="botao-aventura"
                onClick={() => abrirPagina("menu")}
              >
                Sua aventura começa aqui. <span>→</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* MENU PRINCIPAL */}
      {pagina === "menu" && (
        <main className="tela-menu">
          <div className="menu-conteudo">
            <span className="texto-boas-vindas">
              ESCOLHA SEU DESTINO
            </span>

            <h1>Olá, treinador!</h1>
            <p>O que deseja explorar hoje?</p>

            <div className="opcoes-menu">
              <button onClick={() => abrirPagina("pokemons")}>
                <span className="icone-menu">✿</span>
                <span className="texto-opcao">
                  <strong>Pokémons</strong>
                  <small>Explore o mundo Pokémon</small>
                </span>
                <span className="seta-menu">→</span>
              </button>

              <button onClick={() => abrirPagina("favoritos")}>
                <span className="icone-menu">♥</span>
                <span className="texto-opcao">
                  <strong>Favoritos</strong>
                  <small>Seus Pokémon especiais</small>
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

      {/* ÁREA INTERNA COM MENU LATERAL */}
      {["pokemons", "favoritos", "sobre"].includes(pagina) && (
        <div className="area-interna">

          <aside className="menu-lateral">
            <div className="lateral-logo">
              <span>✿</span>
              <strong>Pokédex</strong>
              <small>Seu mundo Pokémon</small>
            </div>

            <div className="lateral-separador">
              NAVEGAÇÃO
            </div>

            <button
              className="item-menu"
              onClick={() => abrirPagina("inicio")}
            >
              <span>⌂</span> Início
            </button>

            <button
              className={`item-menu ${pagina === "pokemons" ? "selecionado" : ""}`}
              onClick={() => abrirPagina("pokemons")}
            >
              <span>✿</span> Pokémons
            </button>

            <button
              className={`item-menu ${pagina === "favoritos" ? "selecionado" : ""}`}
              onClick={() => abrirPagina("favoritos")}
            >
              <span>♡</span> Favoritos
              <small className="contador-lateral">{favoritos.length}</small>
            </button>

            <button
              className={`item-menu ${pagina === "sobre" ? "selecionado" : ""}`}
              onClick={() => abrirPagina("sobre")}
            >
              <span>✧</span> Sobre
            </button>

            <div className="lateral-rodape">
              <span>♡</span>
              <p>Explore, descubra e se divirta!</p>
            </div>

            <button
              className="botao-voltar-lateral"
              onClick={() => abrirPagina("menu")}
            >
              ← Menu principal
            </button>
          </aside>

          <main className="conteudo-interno">

            {/* PÁGINA DOS POKÉMONS */}
            {pagina === "pokemons" && (
              <section className="pagina-pokemon">

                <div className="cabecalho-pagina">
                  <div>
                    <span className="mini-etiqueta">
                      SUA ENCICLOPÉDIA DIGITAL
                    </span>
                    <h1>Explore os Pokémon</h1>
                    <p>Conheça cada detalhe do seu próximo companheiro.</p>
                  </div>

                  <div className="cabecalho-decoracao">✿</div>
                </div>

                <div className="barra-ferramentas">
                  <div className="pesquisa-container">
                    <span>⌕</span>
                    <input
                      type="text"
                      placeholder="Pesquise por nome ou número..."
                      value={pesquisa}
                      onChange={(e) => setPesquisa(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") pesquisarPokemon();
                      }}
                    />
                    <button onClick={pesquisarPokemon}>
                      Pesquisar
                    </button>
                  </div>

                  <div className="filtro-tipos">
                    <label htmlFor="filtro-tipo">Tipo</label>
                    <select
                      id="filtro-tipo"
                      value={tipoSelecionado}
                      onChange={(e) => filtrarTipo(e.target.value)}
                    >
                      <option value="">Todos</option>
                      {Object.entries(nomesTipos).map(([valor, nome]) => (
                        <option key={valor} value={valor}>
                          {nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {carregando && (
                  <div className="mensagem-carregando">
                    <span>✿</span>
                    <p>Preparando sua Pokédex...</p>
                  </div>
                )}

                {erro && <p className="erro">{erro}</p>}

                {!carregando && pokemon && (
                  <div className="painel-pokemon">

                    {/* ÁREA CENTRAL */}
                    <section className="pokemon-visual">
                      <div className="visual-topo">
                        <span>POKÉMON EM DESTAQUE</span>
                        <strong>
                          Nº {String(pokemon.id).padStart(3, "0")}
                        </strong>
                      </div>

                      <div className="imagem-fundo">
                        <span className="decoracao-visual decoracao-um">✿</span>
                        <span className="decoracao-visual decoracao-dois">✧</span>
                        <span className="decoracao-visual decoracao-tres">♡</span>

                        <img
                          src={imagemPokemon(pokemon)}
                          alt={pokemon.name}
                          className="imagem-destaque"
                        />
                      </div>

                      <div className="identificacao-pokemon">
                        <span>OLÁ, EU SOU</span>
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
                      </div>

                      <div className="controles-pokemon">
                        <button
                          onClick={() => navegarPokemon(-1)}
                          title="Pokémon anterior"
                        >
                          ←
                        </button>

                        <span>
                          {indiceAtual + 1} / {listaPokemon.length}
                        </span>

                        <button
                          onClick={() => navegarPokemon(1)}
                          title="Próximo Pokémon"
                        >
                          →
                        </button>
                      </div>
                    </section>

                    {/* PAINEL DE INFORMAÇÕES */}
                    <aside className="painel-informacoes">
                      <div className="informacoes-topo">
                        <div>
                          <span className="mini-etiqueta">FICHA POKÉMON</span>
                          <h2>Informações</h2>
                        </div>

                        <span className="icone-ficha">♡</span>
                      </div>

                      <div className="acoes-pokemon">
                        <button
                          className={mostrarShiny ? "acao-ativa" : ""}
                          onClick={() => setMostrarShiny(!mostrarShiny)}
                        >
                          ✨ {mostrarShiny ? "Ver normal" : "Ver Shiny"}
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
                        <div className="medida-card">
                          <span>Altura</span>
                          <strong>{pokemon.height / 10} m</strong>
                        </div>

                        <div className="medida-card">
                          <span>Peso</span>
                          <strong>{pokemon.weight / 10} kg</strong>
                        </div>
                      </div>

                      <div className="estatisticas-container">
                        <div className="titulo-estatisticas">
                          <h3>Estatísticas</h3>
                          <span>BASE</span>
                        </div>

                        <div className="estatisticas">
                          {pokemon.stats.map((stat) => (
                            <div className="stat" key={stat.stat.name}>
                              <div className="stat-titulo">
                                <span>
                                  {nomesStats[stat.stat.name] || stat.stat.name}
                                </span>
                                <strong>{stat.base_stat}</strong>
                              </div>

                              <div className="barra">
                                <div
                                  style={{
                                    width: `${Math.min(
                                      (stat.base_stat / 255) * 100,
                                      100
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="dica-pokemon">
                        <span>✧</span>
                        <p>
                          Continue explorando para descobrir novos Pokémon!
                        </p>
                      </div>
                    </aside>
                  </div>
                )}

                {!carregando && !pokemon && !erro && (
                  <div className="mensagem-vazia">
                    Pesquise um Pokémon para começar!
                  </div>
                )}

              </section>
            )}

            {/* PÁGINA DE FAVORITOS */}
            {pagina === "favoritos" && (
              <section className="pagina-secundaria">
                <div className="cabecalho-pagina">
                  <div>
                    <span className="mini-etiqueta">SEUS COMPANHEIROS</span>
                    <h1>Meus favoritos ♥</h1>
                    <p>Os Pokémon que você escolheu guardar.</p>
                  </div>
                </div>

                {favoritos.length === 0 ? (
                  <div className="sem-favoritos">
                    <span>♡</span>
                    <h2>Seu cantinho está vazio!</h2>
                    <p>
                      Explore os Pokémon e favorite aqueles que você mais gosta.
                    </p>
                    <button onClick={() => abrirPagina("pokemons")}>
                      Explorar Pokémon
                    </button>
                  </div>
                ) : (
                  <div className="grid-favoritos">
                    {favoritos.map((item) => (
                      <article className="favorito-card" key={item.id}>
                        <button
                          className="favorito-conteudo"
                          onClick={() => selecionarFavorito(item)}
                        >
                          <span className="favorito-numero">
                            Nº {String(item.id).padStart(3, "0")}
                          </span>

                          <img
                            src={
                              item.sprites.other["official-artwork"].front_default ||
                              ""
                            }
                            alt={item.name}
                          />

                          <strong>{item.name}</strong>
                        </button>

                        <button
                          className="remover-favorito"
                          onClick={() => removerFavorito(item.id)}
                        >
                          ♥ Remover
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* PÁGINA SOBRE */}
            {pagina === "sobre" && (
              <section className="pagina-secundaria">
                <div className="cabecalho-pagina">
                  <div>
                    <span className="mini-etiqueta">CONHEÇA O PROJETO</span>
                    <h1>Sobre a Pokédex</h1>
                    <p>Um pequeno espaço para explorar o universo Pokémon.</p>
                  </div>
                </div>

                <div className="sobre-card">
                  <span className="sobre-icone">✿</span>
                  <h2>Seu universo Pokémon!</h2>

                  <p>
                    Esta Pokédex foi desenvolvida para explorar o universo
                    Pokémon de uma maneira interativa e divertida.
                  </p>

                  <p>
                    Aqui você pode pesquisar Pokémon, consultar suas
                    informações, descobrir seus tipos, visualizar estatísticas
                    e montar sua própria lista de favoritos.
                  </p>

                  <div className="tecnologias">
                    <span>React</span>
                    <span>TypeScript</span>
                    <span>CSS</span>
                    <span>PokéAPI</span>
                  </div>
                </div>
              </section>
            )}

          </main>
        </div>
      )}

      <footer className="rodape">
        <p>Feito com carinho ♡ • Pokédex</p>
      </footer>
    </div>
  );
}

export default App;