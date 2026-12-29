// marca o passo fora da tela: com a janela minimizada o navegador atrasa os relógios da página, mas não este
setInterval(function () { postMessage(0); }, 5000);
