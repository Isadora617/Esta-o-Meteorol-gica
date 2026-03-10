const apiKey = "6f0118bb013a6653c5598a39df5424da";

// 1. INICIALIZAÇÃO DO GLOBO
let world;
try {
    world = Globe()
        (document.getElementById('globeViz'))
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .showAtmosphere(true)
        .atmosphereColor('#38bdf8');

    world.controls().autoRotate = true;
    world.controls().autoRotateSpeed = 0.5;
    world.width(window.innerWidth).height(window.innerHeight);
} catch (e) { console.error("Erro no Globo:", e); }

// 2. FUNÇÕES DE VIAGEM E BUSCA
function viajarPara(lat, lon) {
    if (world) {
        world.controls().autoRotate = false;
        world.pointOfView({ lat: lat, lng: lon, altitude: 2 }, 2000);
        world.pointsData([{ lat, lng: lon, size: 0.6, color: '#38bdf8' }]);
    }
}

async function fazerRequisicao(url) {
    try {
        const resposta = await fetch(url);
        const dados = await resposta.json();

        if (resposta.status === 401) {
            alert("ERRO 401: Sua chave API ainda não ativou. Aguarde 30-60 min.");
            return;
        }
        if (resposta.status !== 200) {
            alert("Local não encontrado.");
            return;
        }

        localStorage.setItem('clima_cache', JSON.stringify(dados));
        salvarNoHistorico(dados.name);
        mostrarDados(dados);
        viajarPara(dados.coord.lat, dados.coord.lon);
    } catch (e) { console.error(e); }
}

function mostrarDados(dados) {
    document.getElementById('cidadeNome').innerText = dados.name;
    document.getElementById('temperatura').innerText = `${Math.floor(dados.main.temp)}°C`;
    document.getElementById('descricao').innerText = dados.weather[0].description;
    document.getElementById('umidade').innerText = `Umidade: ${dados.main.humidity}%`;
    document.getElementById('coordsText').innerText = `LAT: ${dados.coord.lat} | LON: ${dados.coord.lon}`;
    document.getElementById('climaIcone').src = `https://openweathermap.org/img/wn/${dados.weather[0].icon}@2x.png`;
    document.getElementById('weatherCard').classList.remove('hidden');
}

// 3. EVENTOS DOS BOTÕES
document.getElementById('btnBuscar').addEventListener('click', () => {
    const cidade = document.getElementById('cidadeInput').value;
    if (cidade) {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&appid=${apiKey}&units=metric&lang=pt_br`;
        fazerRequisicao(url);
    }
});

document.getElementById('btnGps').addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            const { latitude, longitude } = pos.coords;
            const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric&lang=pt_br`;
            fazerRequisicao(url);
        }, () => alert("Permita o acesso ao GPS nas configurações do navegador."));
    }
});

// 4. HISTÓRICO E CACHE
function salvarNoHistorico(cidade) {
    let hist = JSON.parse(localStorage.getItem('historico_cidades')) || [];
    hist = hist.filter(c => c !== cidade);
    hist.unshift(cidade);
    if (hist.length > 5) hist.pop();
    localStorage.setItem('historico_cidades', JSON.stringify(hist));
    renderizarHistorico();
}

function renderizarHistorico() {
    const container = document.getElementById('historicoContainer');
    const hist = JSON.parse(localStorage.getItem('historico_cidades')) || [];
    container.innerHTML = '';
    hist.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'btn-hist';
        btn.innerText = c;
        btn.onclick = () => {
            const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(c)}&appid=${apiKey}&units=metric&lang=pt_br`;
            fazerRequisicao(url);
        };
        container.appendChild(btn);
    });
}

window.onload = () => {
    const ultimo = localStorage.getItem('clima_cache');
    if (ultimo) {
        const d = JSON.parse(ultimo);
        mostrarDados(d);
        setTimeout(() => viajarPara(d.coord.lat, d.coord.lon), 1000);
    }
    renderizarHistorico();
};