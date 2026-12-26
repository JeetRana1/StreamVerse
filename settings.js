(() => {
    const key = 'streamverse:interface-style-v2';
    localStorage.removeItem('streamverse:ticket-amoled-v1');
    const buttons = [...document.querySelectorAll('[data-style-choice]')];
    const apply = (style, persist = false) => {
        const selected = style === 'normal' ? 'normal' : 'ticket';
        document.documentElement.dataset.interfaceStyle = selected;
        buttons.forEach((button) => button.classList.toggle('active', button.dataset.styleChoice === selected));
        if (persist) localStorage.setItem(key, selected);
    };
    apply(localStorage.getItem(key) || 'normal');
    buttons.forEach((button) => button.addEventListener('click', () => apply(button.dataset.styleChoice)));
    document.getElementById('settings-save')?.addEventListener('click', (event) => {
        const button = event.currentTarget;
        localStorage.setItem(key, document.documentElement.dataset.interfaceStyle || 'normal');
        button.innerHTML = '<i class="fa-solid fa-check"></i> Saved';
        window.setTimeout(() => {
            button.innerHTML = '<i class="fa-solid fa-check"></i> Save changes';
        }, 1600);
    });
})();
