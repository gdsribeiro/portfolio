// Mantém a aba e o endereço (#inicio, #experiencia, #projetos) em sincronia.
const tabs = [...document.querySelectorAll('[data-bs-toggle="tab"]')];

function showTabFromAddress() {
  const tab = tabs.find((link) => link.hash === location.hash) ?? tabs[0];
  bootstrap.Tab.getOrCreateInstance(tab).show();
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
  });
}

// O popstate cobre os botões voltar e avançar e a edição do endereço.
window.addEventListener('popstate', showTabFromAddress);
showTabFromAddress();
