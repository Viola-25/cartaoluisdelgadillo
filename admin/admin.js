(function () {
    'use strict';

    const cfg = window.SUPABASE_CONFIG;
    if (!cfg || !cfg.url || !cfg.anonKey || !window.supabase) {
        document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif;text-align:center;">Configuração do Supabase ausente em <code>supabase-config.js</code>.</div>';
        return;
    }

    const client = window.supabase.createClient(cfg.url, cfg.anonKey);

    const CONTATO_TIPOS = [
        { value: 'email', label: 'Email', icon: 'fas fa-envelope' },
        { value: 'telefone', label: 'Telefone', icon: 'fas fa-phone' },
        { value: 'whatsapp', label: 'WhatsApp', icon: 'fab fa-whatsapp' },
        { value: 'instagram', label: 'Instagram', icon: 'fab fa-instagram' },
        { value: 'linkedin', label: 'LinkedIn', icon: 'fab fa-linkedin-in' },
        { value: 'lattes', label: 'Currículo Lattes', icon: 'fas fa-file-alt' },
        { value: 'site', label: 'Site', icon: 'fas fa-globe' },
        { value: 'outro', label: 'Outro (ícone livre)', icon: 'fas fa-link' }
    ];

    const ICON_CHOICES = [
        { cls: 'fas fa-link', label: 'Link' },
        { cls: 'fas fa-globe', label: 'Site' },
        { cls: 'fas fa-envelope', label: 'Email' },
        { cls: 'fas fa-phone', label: 'Telefone' },
        { cls: 'fab fa-whatsapp', label: 'WhatsApp' },
        { cls: 'fab fa-instagram', label: 'Instagram' },
        { cls: 'fab fa-linkedin-in', label: 'LinkedIn' },
        { cls: 'fab fa-youtube', label: 'YouTube' },
        { cls: 'fab fa-facebook-f', label: 'Facebook' },
        { cls: 'fab fa-telegram-plane', label: 'Telegram' },
        { cls: 'fas fa-calendar-check', label: 'Agendar' },
        { cls: 'fas fa-map-marker-alt', label: 'Local' },
        { cls: 'fas fa-file-medical', label: 'Prontuário' },
        { cls: 'fas fa-stethoscope', label: 'Consulta' },
        { cls: 'fas fa-hospital', label: 'Hospital' },
        { cls: 'fas fa-graduation-cap', label: 'Acadêmico' },
        { cls: 'fas fa-book-medical', label: 'Publicação' },
        { cls: 'fas fa-video', label: 'Teleconsulta' }
    ];

    const DEFAULT_COLORS = {
        cor_primaria: '#2c5aa0',
        cor_secundaria: '#4a90e2',
        cor_fundo: '#f5f7fa',
        cor_texto: '#2c3e50'
    };

    const state = {
        user: null,
        activeTab: 'identidade',
        identidade: null,
        resumo: [],
        contatos: [],
        formacao: [],
        experiencias: [],
        links: [],
        fotos: [],
        arquivos: [],
        secoes: [],
        initialIds: {
            resumo_paragrafos: new Set(),
            contatos: new Set(),
            formacao: new Set(),
            experiencias: new Set(),
            links: new Set(),
            fotos: new Set(),
            arquivos: new Set(),
            secoes: new Set()
        }
    };

    // Elementos de Auth
    const authView = document.getElementById('auth-view');
    const adminView = document.getElementById('admin-view');
    const authError = document.getElementById('auth-error');
    const authSuccess = document.getElementById('auth-success');
    const loginForm = document.getElementById('login-form');
    const recoveryForm = document.getElementById('recovery-form');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const userBadge = document.getElementById('user-email-badge');
    const globalStatus = document.getElementById('global-status');
    const tabContent = document.getElementById('tab-content');
    const navButtons = document.querySelectorAll('.nav-btn');
    const mobileTabSelect = document.getElementById('mobile-tab-select');

    function showAuthMessage(type, msg) {
        authError.classList.add('hidden');
        authSuccess.classList.add('hidden');
        if (!msg) return;
        const target = type === 'error' ? authError : authSuccess;
        target.textContent = msg;
        target.classList.remove('hidden');
    }

    function showGlobalStatus(type, msg) {
        if (!msg) {
            globalStatus.classList.add('hidden');
            return;
        }
        globalStatus.className = 'alert ' + (type === 'error' ? 'alert-error' : 'alert-success');
        globalStatus.textContent = msg;
        globalStatus.classList.remove('hidden');
        globalStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function esc(val) {
        return String(val == null ? '' : val).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function sanitizeFilename(name) {
        return String(name || 'arquivo')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9._-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .toLowerCase() || 'arquivo';
    }

    async function uploadToStorage(bucket, file, prefix) {
        const cleanName = sanitizeFilename(file.name);
        const path = (prefix ? prefix + '/' : '') + Date.now() + '-' + cleanName;
        const { error: upErr } = await client.storage.from(bucket).upload(path, file, {
            upsert: true,
            contentType: file.type || undefined
        });
        if (upErr) throw upErr;
        const { data: pubData } = client.storage.from(bucket).getPublicUrl(path);
        return { url: pubData.publicUrl, path: path };
    }

    // Autenticação
    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        showAuthMessage(null, '');
        const btn = document.getElementById('login-btn');
        btn.disabled = true;
        try {
            const { error } = await client.auth.signInWithPassword({
                email: loginEmail.value.trim(),
                password: loginPassword.value
            });
            if (error) {
                showAuthMessage('error', 'E-mail ou senha inválidos. Verifique os dados e tente novamente.');
            }
        } catch (err) {
            showAuthMessage('error', 'Não foi possível entrar agora: ' + err.message);
        } finally {
            btn.disabled = false;
        }
    });

    document.getElementById('forgot-password-btn').addEventListener('click', async function () {
        showAuthMessage(null, '');
        const email = loginEmail.value.trim();
        if (!email) {
            showAuthMessage('error', 'Digite seu e-mail no campo acima e clique novamente em "Esqueci a senha".');
            loginEmail.focus();
            return;
        }
        try {
            const redirectTo = window.location.origin + window.location.pathname;
            const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo });
            if (error) throw error;
            showAuthMessage('success', 'Enviamos um link para redefinir sua senha para ' + email + '. Confira sua caixa de entrada e o spam.');
        } catch (err) {
            showAuthMessage('error', 'Erro ao enviar e-mail de recuperação: ' + err.message);
        }
    });

    recoveryForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        showAuthMessage(null, '');
        const p1 = document.getElementById('new-password').value;
        const p2 = document.getElementById('confirm-password').value;
        if (p1 !== p2) {
            showAuthMessage('error', 'As senhas não conferem.');
            return;
        }
        try {
            const { error } = await client.auth.updateUser({ password: p1 });
            if (error) throw error;
            recoveryForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
            showAuthMessage('success', 'Senha atualizada com sucesso!');
            await enterAdmin();
        } catch (err) {
            showAuthMessage('error', 'Não foi possível atualizar a senha: ' + err.message);
        }
    });

    document.getElementById('logout-btn').addEventListener('click', async function () {
        await client.auth.signOut();
    });

    async function loadAllData() {
        tabContent.innerHTML = '<p class="loading-text">Carregando dados do painel…</p>';
        const res = await Promise.all([
            client.from('identidade').select('*').eq('id', 1).maybeSingle(),
            client.from('resumo_paragrafos').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('contatos').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('formacao').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('experiencias').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('links').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('fotos').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('arquivos').select('*').order('ordem', { ascending: true }).order('id', { ascending: true }),
            client.from('secoes').select('*').order('ordem', { ascending: true }).order('id', { ascending: true })
        ]);

        for (let i = 0; i < res.length; i++) {
            if (res[i].error) throw res[i].error;
        }

        state.identidade = res[0].data || {
            id: 1,
            nome: '',
            mostrar_nome: true,
            foto_url: '',
            mostrar_foto: true,
            capa_url: '',
            mostrar_capa: false,
            especialidade_pt: '',
            especialidade_es: '',
            mostrar_especialidade: true,
            bio_pt: '',
            bio_es: '',
            mostrar_bio: false,
            cor_primaria: DEFAULT_COLORS.cor_primaria,
            cor_secundaria: DEFAULT_COLORS.cor_secundaria,
            cor_fundo: DEFAULT_COLORS.cor_fundo,
            cor_texto: DEFAULT_COLORS.cor_texto,
            endereco_pt: '',
            endereco_es: '',
            mapa_url: '',
            mostrar_localizacao: false,
            mostrar_salvar_contato: true,
            mostrar_qrcode: true,
            mostrar_compartilhar: true,
            rodape_pt: 'Todos os direitos reservados.',
            rodape_es: 'Todos los derechos reservados.'
        };

        state.resumo = res[1].data || [];
        state.contatos = res[2].data || [];
        state.formacao = res[3].data || [];
        state.experiencias = res[4].data || [];
        state.links = res[5].data || [];
        state.fotos = res[6].data || [];
        state.arquivos = res[7].data || [];
        state.secoes = res[8].data || [];

        state.initialIds.resumo_paragrafos = new Set(state.resumo.map(function (r) { return r.id; }));
        state.initialIds.contatos = new Set(state.contatos.map(function (r) { return r.id; }));
        state.initialIds.formacao = new Set(state.formacao.map(function (r) { return r.id; }));
        state.initialIds.experiencias = new Set(state.experiencias.map(function (r) { return r.id; }));
        state.initialIds.links = new Set(state.links.map(function (r) { return r.id; }));
        state.initialIds.fotos = new Set(state.fotos.map(function (r) { return r.id; }));
        state.initialIds.arquivos = new Set(state.arquivos.map(function (r) { return r.id; }));
        state.initialIds.secoes = new Set(state.secoes.map(function (r) { return r.id; }));
    }

    async function enterAdmin() {
        authView.classList.add('hidden');
        adminView.classList.remove('hidden');
        userBadge.textContent = state.user ? state.user.email : '';
        try {
            await loadAllData();
            renderActiveTab();
        } catch (err) {
            showGlobalStatus('error', 'Erro ao carregar os dados: ' + err.message);
            tabContent.innerHTML = '';
        }
    }

    function leaveAdmin() {
        adminView.classList.add('hidden');
        authView.classList.remove('hidden');
        showGlobalStatus(null, '');
    }

    client.auth.onAuthStateChange(async function (event, session) {
        if (event === 'PASSWORD_RECOVERY') {
            adminView.classList.add('hidden');
            authView.classList.remove('hidden');
            loginForm.classList.add('hidden');
            recoveryForm.classList.remove('hidden');
            showAuthMessage('success', 'Link validado. Defina sua nova senha abaixo.');
            return;
        }
        state.user = session && session.user ? session.user : null;
        if (state.user) {
            await enterAdmin();
        } else {
            leaveAdmin();
        }
    });

    function switchTab(tab) {
        state.activeTab = tab;
        navButtons.forEach(function (b) {
            b.classList.toggle('active', b.dataset.tab === tab);
        });
        if (mobileTabSelect && mobileTabSelect.value !== tab) {
            mobileTabSelect.value = tab;
        }
        showGlobalStatus(null, '');
        renderActiveTab();
    }

    navButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            switchTab(btn.dataset.tab);
        });
    });

    if (mobileTabSelect) {
        mobileTabSelect.addEventListener('change', function () {
            switchTab(mobileTabSelect.value);
        });
    }

    // Sincronização genérica de tabela em lista
    async function syncTableList(tableName, items, mapPayload) {
        const currentIds = new Set(items.filter(function (it) { return it.id != null; }).map(function (it) { return it.id; }));
        const initialSet = state.initialIds[tableName];
        const toDelete = Array.from(initialSet).filter(function (id) { return !currentIds.has(id); });

        if (toDelete.length > 0) {
            const { error: delErr } = await client.from(tableName).delete().in('id', toDelete);
            if (delErr) throw delErr;
        }

        for (let idx = 0; idx < items.length; idx++) {
            const item = items[idx];
            const payload = mapPayload(item, idx + 1);
            if (item.id != null) {
                const { error: updErr } = await client.from(tableName).update(payload).eq('id', item.id);
                if (updErr) throw updErr;
            } else {
                const { data: insData, error: insErr } = await client.from(tableName).insert(payload).select().single();
                if (insErr) throw insErr;
                item.id = insData.id;
            }
        }

        state.initialIds[tableName] = new Set(items.filter(function (it) { return it.id != null; }).map(function (it) { return it.id; }));
    }

    function moveItem(arr, index, delta) {
        const target = index + delta;
        if (target < 0 || target >= arr.length) return;
        const tmp = arr[index];
        arr[index] = arr[target];
        arr[target] = tmp;
    }

    // Helper para listas recolhíveis
    function renderListTab(opts) {
        const items = opts.items;
        tabContent.innerHTML =
            '<div class="panel-header">' +
                '<div><h2>' + esc(opts.title) + '</h2><p class="panel-subtitle">' + esc(opts.subtitle) + '</p></div>' +
                '<button type="button" class="btn btn-primary" id="save-top-btn"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>' +
            '<div id="list-container" class="items-list"></div>' +
            '<div class="panel-footer">' +
                '<button type="button" class="btn btn-secondary" id="add-item-btn"><i class="fas fa-plus" aria-hidden="true"></i> ' + esc(opts.addLabel) + '</button>' +
                '<button type="button" class="btn btn-primary" id="save-bottom-btn"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>';

        const listContainer = document.getElementById('list-container');

        function drawItems() {
            listContainer.innerHTML = '';
            if (items.length === 0) {
                listContainer.innerHTML = '<p class="loading-text">Nenhum item adicionado ainda. Clique em "' + esc(opts.addLabel) + '".</p>';
                return;
            }

            items.forEach(function (item, idx) {
                const card = document.createElement('div');
                card.className = 'item-card' + (item._open ? '' : ' collapsed') + (item.visivel === false ? ' is-hidden-item' : '');

                const header = document.createElement('div');
                header.className = 'item-card-header';

                const titleWrap = document.createElement('div');
                titleWrap.className = 'item-card-title';
                titleWrap.innerHTML =
                    '<i class="fas ' + (item._open ? 'fa-chevron-down' : 'fa-chevron-right') + '" aria-hidden="true"></i>' +
                    '<span class="item-card-summary">' + esc(opts.summary(item, idx)) + '</span>' +
                    (item.visivel === false ? '<span class="badge-hidden">Oculto</span>' : '');

                titleWrap.addEventListener('click', function () {
                    item._open = !item._open;
                    drawItems();
                });

                const actions = document.createElement('div');
                actions.className = 'item-card-actions';

                const visBtn = document.createElement('button');
                visBtn.type = 'button';
                visBtn.className = 'btn-icon';
                visBtn.title = item.visivel === false ? 'Mostrar no cartão' : 'Ocultar do cartão';
                visBtn.innerHTML = '<i class="fas ' + (item.visivel === false ? 'fa-eye-slash' : 'fa-eye') + '" aria-hidden="true"></i>';
                visBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    item.visivel = item.visivel === false;
                    drawItems();
                });

                const upBtn = document.createElement('button');
                upBtn.type = 'button';
                upBtn.className = 'btn-icon';
                upBtn.title = 'Subir';
                upBtn.disabled = idx === 0;
                upBtn.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
                upBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    moveItem(items, idx, -1);
                    drawItems();
                });

                const downBtn = document.createElement('button');
                downBtn.type = 'button';
                downBtn.className = 'btn-icon';
                downBtn.title = 'Descer';
                downBtn.disabled = idx === items.length - 1;
                downBtn.innerHTML = '<i class="fas fa-arrow-down" aria-hidden="true"></i>';
                downBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    moveItem(items, idx, 1);
                    drawItems();
                });

                actions.appendChild(visBtn);
                actions.appendChild(upBtn);
                actions.appendChild(downBtn);

                if (!opts.preventDelete || !opts.preventDelete(item)) {
                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'btn-icon danger';
                    delBtn.title = 'Remover';
                    delBtn.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';
                    delBtn.addEventListener('click', function (e) {
                        e.stopPropagation();
                        items.splice(idx, 1);
                        drawItems();
                    });
                    actions.appendChild(delBtn);
                }

                header.appendChild(titleWrap);
                header.appendChild(actions);

                const body = document.createElement('div');
                body.className = 'item-card-body';
                opts.renderFields(body, item, idx, drawItems);

                card.appendChild(header);
                card.appendChild(body);
                listContainer.appendChild(card);
            });
        }

        drawItems();

        document.getElementById('add-item-btn').addEventListener('click', function () {
            const newItem = opts.createEmpty();
            newItem._open = true;
            items.push(newItem);
            drawItems();
        });

        async function handleSave() {
            const topBtn = document.getElementById('save-top-btn');
            const botBtn = document.getElementById('save-bottom-btn');
            topBtn.disabled = true;
            botBtn.disabled = true;
            showGlobalStatus(null, '');
            try {
                await opts.onSave();
                showGlobalStatus('success', 'Alterações salvas com sucesso! O site já está atualizado.');
                drawItems();
            } catch (err) {
                showGlobalStatus('error', 'Erro ao salvar: ' + err.message);
            } finally {
                topBtn.disabled = false;
                botBtn.disabled = false;
            }
        }

        document.getElementById('save-top-btn').addEventListener('click', handleSave);
        document.getElementById('save-bottom-btn').addEventListener('click', handleSave);
    }

    // 1. Nome, foto e especialidade
    function renderIdentidadeTab() {
        const id = state.identidade;
        tabContent.innerHTML =
            '<div class="panel-header">' +
                '<div><h2>1. Nome, foto e especialidade</h2><p class="panel-subtitle">Topo do cartão, foto de perfil, capa, localização e botões rápidos.</p></div>' +
                '<button type="button" class="btn btn-primary" id="save-id-top"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>' +
            '<div class="form-stack">' +
                '<div class="field">' +
                    '<label for="id-nome">Nome completo</label>' +
                    '<input type="text" id="id-nome" value="' + esc(id.nome) + '" />' +
                    '<span class="field-hint">Aparece no topo do cartão e no rodapé.</span>' +
                '</div>' +

                '<div class="field">' +
                    '<label>Foto</label>' +
                    '<div class="upload-box">' +
                        '<img id="id-foto-preview" class="preview-circle" src="' + esc(id.foto_url || '') + '" alt="Prévia da foto" />' +
                        '<div class="upload-controls">' +
                            '<div class="upload-btn-row">' +
                                '<input type="file" id="id-foto-file" accept="image/*" class="hidden" />' +
                                '<button type="button" id="id-foto-upload-btn" class="btn btn-secondary"><i class="fas fa-upload" aria-hidden="true"></i> Enviar nova foto</button>' +
                                '<button type="button" id="id-foto-clear-btn" class="btn btn-outline-danger">Remover foto</button>' +
                            '</div>' +
                            '<input type="url" id="id-foto-url" value="' + esc(id.foto_url) + '" placeholder="https://..." />' +
                            '<span class="field-hint">Foto quadrada (ex. 600x600). O site recorta em círculo.</span>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                '<div class="field">' +
                    '<label>Foto de capa ou logo (opcional)</label>' +
                    '<div class="upload-box">' +
                        '<img id="id-capa-preview" class="preview-rect" src="' + esc(id.capa_url || '') + '" alt="Prévia da capa" />' +
                        '<div class="upload-controls">' +
                            '<div class="upload-btn-row">' +
                                '<input type="file" id="id-capa-file" accept="image/*" class="hidden" />' +
                                '<button type="button" id="id-capa-upload-btn" class="btn btn-secondary"><i class="fas fa-upload" aria-hidden="true"></i> Enviar imagem de capa</button>' +
                                '<button type="button" id="id-capa-clear-btn" class="btn btn-outline-danger">Remover capa</button>' +
                            '</div>' +
                            '<input type="url" id="id-capa-url" value="' + esc(id.capa_url) + '" placeholder="https://..." />' +
                            '<span class="field-hint">Imagem horizontal exibida acima da foto de perfil quando ativada abaixo.</span>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                '<div class="form-grid-2">' +
                    '<div class="field">' +
                        '<label for="id-esp-pt">Especialidade (português)</label>' +
                        '<input type="text" id="id-esp-pt" value="' + esc(id.especialidade_pt) + '" />' +
                        '<span class="field-hint">Aparece embaixo do nome. Ex.: Médico Pediatra e Neonatologista</span>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label for="id-esp-es">Especialidade (espanhol)</label>' +
                        '<input type="text" id="id-esp-es" value="' + esc(id.especialidade_es) + '" />' +
                        '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                    '</div>' +
                '</div>' +

                '<div class="form-grid-2">' +
                    '<div class="field">' +
                        '<label for="id-bio-pt">Frase curta / bio no topo (português)</label>' +
                        '<textarea id="id-bio-pt">' + esc(id.bio_pt) + '</textarea>' +
                        '<span class="field-hint">Opcional. Aparece abaixo da especialidade quando ativada.</span>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label for="id-bio-es">Frase curta / bio no topo (espanhol)</label>' +
                        '<textarea id="id-bio-es">' + esc(id.bio_es) + '</textarea>' +
                        '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                    '</div>' +
                '</div>' +

                '<div class="form-grid-2">' +
                    '<div class="field">' +
                        '<label for="id-end-pt">Endereço / cidade (português)</label>' +
                        '<input type="text" id="id-end-pt" value="' + esc(id.endereco_pt) + '" placeholder="Ex.: São Bernardo do Campo - SP" />' +
                    '</div>' +
                    '<div class="field">' +
                        '<label for="id-end-es">Endereço / cidade (espanhol)</label>' +
                        '<input type="text" id="id-end-es" value="' + esc(id.endereco_es) + '" />' +
                        '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                    '</div>' +
                '</div>' +

                '<div class="field">' +
                    '<label for="id-mapa-url">Link do mapa (Google Maps)</label>' +
                    '<input type="url" id="id-mapa-url" value="' + esc(id.mapa_url) + '" placeholder="https://maps.google.com/..." />' +
                '</div>' +

                '<div class="form-grid-2">' +
                    '<div class="field">' +
                        '<label for="id-rodape-pt">Texto do rodapé (português)</label>' +
                        '<input type="text" id="id-rodape-pt" value="' + esc(id.rodape_pt) + '" />' +
                    '</div>' +
                    '<div class="field">' +
                        '<label for="id-rodape-es">Texto do rodapé (espanhol)</label>' +
                        '<input type="text" id="id-rodape-es" value="' + esc(id.rodape_es) + '" />' +
                        '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                    '</div>' +
                '</div>' +

                '<div class="field">' +
                    '<label>Mostrar ou esconder elementos do cartão</label>' +
                    '<div class="toggle-grid">' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-nome" ' + (id.mostrar_nome !== false ? 'checked' : '') + ' /> Mostrar nome</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-foto" ' + (id.mostrar_foto !== false ? 'checked' : '') + ' /> Mostrar foto de perfil</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-capa" ' + (id.mostrar_capa ? 'checked' : '') + ' /> Mostrar foto de capa</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-esp" ' + (id.mostrar_especialidade !== false ? 'checked' : '') + ' /> Mostrar especialidade</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-bio" ' + (id.mostrar_bio ? 'checked' : '') + ' /> Mostrar frase curta / bio</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-loc" ' + (id.mostrar_localizacao ? 'checked' : '') + ' /> Mostrar endereço e mapa</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-vcf" ' + (id.mostrar_salvar_contato !== false ? 'checked' : '') + ' /> Botão "Salvar contato"</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-qr" ' + (id.mostrar_qrcode !== false ? 'checked' : '') + ' /> Botão "QR Code"</label>' +
                        '<label class="checkbox-row"><input type="checkbox" id="id-show-share" ' + (id.mostrar_compartilhar !== false ? 'checked' : '') + ' /> Botão flutuante compartilhar</label>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="panel-footer">' +
                '<span></span>' +
                '<button type="button" class="btn btn-primary" id="save-id-bottom"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>';

        const fotoPreview = document.getElementById('id-foto-preview');
        const fotoUrlInput = document.getElementById('id-foto-url');
        const fotoFile = document.getElementById('id-foto-file');
        document.getElementById('id-foto-upload-btn').addEventListener('click', function () { fotoFile.click(); });
        document.getElementById('id-foto-clear-btn').addEventListener('click', function () {
            fotoUrlInput.value = '';
            fotoPreview.src = '';
        });
        fotoUrlInput.addEventListener('input', function () { fotoPreview.src = fotoUrlInput.value; });
        fotoFile.addEventListener('change', async function () {
            if (!fotoFile.files || !fotoFile.files[0]) return;
            try {
                showGlobalStatus('success', 'Enviando foto…');
                const uploaded = await uploadToStorage('fotos', fotoFile.files[0], 'perfil');
                fotoUrlInput.value = uploaded.url;
                fotoPreview.src = uploaded.url;
                showGlobalStatus('success', 'Foto enviada! Clique em "Salvar" para publicar no cartão.');
            } catch (err) {
                showGlobalStatus('error', 'Erro ao enviar foto: ' + err.message);
            }
        });

        const capaPreview = document.getElementById('id-capa-preview');
        const capaUrlInput = document.getElementById('id-capa-url');
        const capaFile = document.getElementById('id-capa-file');
        document.getElementById('id-capa-upload-btn').addEventListener('click', function () { capaFile.click(); });
        document.getElementById('id-capa-clear-btn').addEventListener('click', function () {
            capaUrlInput.value = '';
            capaPreview.src = '';
        });
        capaUrlInput.addEventListener('input', function () { capaPreview.src = capaUrlInput.value; });
        capaFile.addEventListener('change', async function () {
            if (!capaFile.files || !capaFile.files[0]) return;
            try {
                showGlobalStatus('success', 'Enviando imagem de capa…');
                const uploaded = await uploadToStorage('fotos', capaFile.files[0], 'capa');
                capaUrlInput.value = uploaded.url;
                capaPreview.src = uploaded.url;
                document.getElementById('id-show-capa').checked = true;
                showGlobalStatus('success', 'Capa enviada! Clique em "Salvar" para publicar no cartão.');
            } catch (err) {
                showGlobalStatus('error', 'Erro ao enviar capa: ' + err.message);
            }
        });

        async function saveIdentidade() {
            const topBtn = document.getElementById('save-id-top');
            const botBtn = document.getElementById('save-id-bottom');
            topBtn.disabled = true;
            botBtn.disabled = true;
            showGlobalStatus(null, '');

            const payload = {
                id: 1,
                nome: document.getElementById('id-nome').value.trim(),
                foto_url: fotoUrlInput.value.trim(),
                capa_url: capaUrlInput.value.trim(),
                especialidade_pt: document.getElementById('id-esp-pt').value.trim(),
                especialidade_es: document.getElementById('id-esp-es').value.trim(),
                bio_pt: document.getElementById('id-bio-pt').value.trim(),
                bio_es: document.getElementById('id-bio-es').value.trim(),
                endereco_pt: document.getElementById('id-end-pt').value.trim(),
                endereco_es: document.getElementById('id-end-es').value.trim(),
                mapa_url: document.getElementById('id-mapa-url').value.trim(),
                rodape_pt: document.getElementById('id-rodape-pt').value.trim() || 'Todos os direitos reservados.',
                rodape_es: document.getElementById('id-rodape-es').value.trim(),
                mostrar_nome: document.getElementById('id-show-nome').checked,
                mostrar_foto: document.getElementById('id-show-foto').checked,
                mostrar_capa: document.getElementById('id-show-capa').checked,
                mostrar_especialidade: document.getElementById('id-show-esp').checked,
                mostrar_bio: document.getElementById('id-show-bio').checked,
                mostrar_localizacao: document.getElementById('id-show-loc').checked,
                mostrar_salvar_contato: document.getElementById('id-show-vcf').checked,
                mostrar_qrcode: document.getElementById('id-show-qr').checked,
                mostrar_compartilhar: document.getElementById('id-show-share').checked
            };

            try {
                const { data: saved, error } = await client.from('identidade').upsert(payload).select().single();
                if (error) throw error;
                state.identidade = saved;
                showGlobalStatus('success', 'Alterações salvas com sucesso! O site já está atualizado.');
            } catch (err) {
                showGlobalStatus('error', 'Erro ao salvar: ' + err.message);
            } finally {
                topBtn.disabled = false;
                botBtn.disabled = false;
            }
        }

        document.getElementById('save-id-top').addEventListener('click', saveIdentidade);
        document.getElementById('save-id-bottom').addEventListener('click', saveIdentidade);
    }

    // 2. Resumo profissional
    function renderResumoTab() {
        renderListTab({
            title: '2. Resumo profissional',
            subtitle: 'Cada item é um parágrafo do resumo. Use as setas para reordenar.',
            addLabel: 'Adicionar parágrafo',
            items: state.resumo,
            summary: function (item) { return item.pt || 'Novo parágrafo'; },
            createEmpty: function () { return { pt: '', es: '', visivel: true }; },
            renderFields: function (body, item) {
                body.innerHTML =
                    '<div class="field">' +
                        '<label>Em português</label>' +
                        '<textarea data-k="pt">' + esc(item.pt) + '</textarea>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label>Em espanhol</label>' +
                        '<textarea data-k="es">' + esc(item.es) + '</textarea>' +
                        '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                    '</div>';
                body.querySelector('[data-k="pt"]').addEventListener('input', function (e) { item.pt = e.target.value; });
                body.querySelector('[data-k="es"]').addEventListener('input', function (e) { item.es = e.target.value; });
            },
            onSave: function () {
                return syncTableList('resumo_paragrafos', state.resumo, function (item, ordem) {
                    return {
                        ordem: ordem,
                        pt: item.pt || '',
                        es: item.es || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 3. Contatos
    function renderContatosTab() {
        renderListTab({
            title: '3. Contatos',
            subtitle: 'Um item para cada forma de contato. Use as setas para mudar a ordem.',
            addLabel: 'Adicionar contato',
            items: state.contatos,
            summary: function (item) {
                return (item.rotulo_pt || 'Novo contato') + (item.valor_pt ? ' — ' + item.valor_pt : '');
            },
            createEmpty: function () {
                return { tipo: 'site', icone: 'fas fa-globe', rotulo_pt: '', rotulo_es: '', valor_pt: '', valor_es: '', link: '', visivel: true };
            },
            renderFields: function (body, item, idx, redraw) {
                const optionsHtml = CONTATO_TIPOS.map(function (t) {
                    return '<option value="' + esc(t.value) + '"' + (item.tipo === t.value ? ' selected' : '') + '>' + esc(t.label) + '</option>';
                }).join('');

                body.innerHTML =
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Ícone</label>' +
                            '<select data-k="tipo">' + optionsHtml + '</select>' +
                            '<span class="field-hint">Só muda o desenho que aparece ao lado.</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Classe do ícone (opcional)</label>' +
                            '<input type="text" data-k="icone" value="' + esc(item.icone) + '" placeholder="Ex.: fas fa-phone" />' +
                            '<span class="field-hint">Preenchido automaticamente ao escolher o tipo, ou personalize.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Rótulo (português)</label>' +
                            '<input type="text" data-k="rotulo_pt" value="' + esc(item.rotulo_pt) + '" />' +
                            '<span class="field-hint">Texto pequeno acima do destaque. Ex.: Email, Telefone, WhatsApp</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Rótulo (espanhol)</label>' +
                            '<input type="text" data-k="rotulo_es" value="' + esc(item.rotulo_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Texto em destaque (português)</label>' +
                            '<input type="text" data-k="valor_pt" value="' + esc(item.valor_pt) + '" />' +
                            '<span class="field-hint">O que aparece em negrito. Ex.: delgadillo@uol.com.br</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Texto em destaque (espanhol)</label>' +
                            '<input type="text" data-k="valor_es" value="' + esc(item.valor_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label>Link</label>' +
                        '<input type="text" data-k="link" value="' + esc(item.link) + '" />' +
                        '<span class="field-hint">Para onde vai ao clicar. Ex.: mailto:nome@email.com, tel:+5511999999999, https://...</span>' +
                    '</div>';

                body.querySelector('[data-k="tipo"]').addEventListener('change', function (e) {
                    item.tipo = e.target.value;
                    const found = CONTATO_TIPOS.find(function (t) { return t.value === item.tipo; });
                    if (found) item.icone = found.icon;
                    redraw();
                });
                ['icone', 'rotulo_pt', 'rotulo_es', 'valor_pt', 'valor_es', 'link'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('contatos', state.contatos, function (item, ordem) {
                    return {
                        ordem: ordem,
                        tipo: item.tipo || 'site',
                        icone: item.icone || '',
                        rotulo_pt: item.rotulo_pt || '',
                        rotulo_es: item.rotulo_es || '',
                        valor_pt: item.valor_pt || '',
                        valor_es: item.valor_es || '',
                        link: item.link || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 4. Formação acadêmica
    function renderFormacaoTab() {
        renderListTab({
            title: '4. Formação acadêmica',
            subtitle: 'Do mais recente para o mais antigo.',
            addLabel: 'Adicionar curso',
            items: state.formacao,
            summary: function (item) {
                return (item.ano ? item.ano + ' — ' : '') + (item.curso_pt || 'Novo curso');
            },
            createEmpty: function () {
                return { ano: '', curso_pt: '', curso_es: '', instituicao: '', visivel: true };
            },
            renderFields: function (body, item) {
                body.innerHTML =
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Ano</label>' +
                            '<input type="text" data-k="ano" value="' + esc(item.ano) + '" />' +
                            '<span class="field-hint">Só o ano. Ex.: 2024</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Instituição</label>' +
                            '<input type="text" data-k="instituicao" value="' + esc(item.instituicao) + '" />' +
                            '<span class="field-hint">Ex.: Centro Universitário São Camilo</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Curso ou título (português)</label>' +
                            '<input type="text" data-k="curso_pt" value="' + esc(item.curso_pt) + '" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Curso ou título (espanhol)</label>' +
                            '<input type="text" data-k="curso_es" value="' + esc(item.curso_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>';
                ['ano', 'instituicao', 'curso_pt', 'curso_es'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('formacao', state.formacao, function (item, ordem) {
                    return {
                        ordem: ordem,
                        ano: item.ano || '',
                        curso_pt: item.curso_pt || '',
                        curso_es: item.curso_es || '',
                        instituicao: item.instituicao || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 5. Experiências profissionais
    function renderExperienciasTab() {
        renderListTab({
            title: '5. Experiências profissionais',
            subtitle: 'Um item por cargo. Use as setas para mudar a ordem.',
            addLabel: 'Adicionar experiência',
            items: state.experiencias,
            summary: function (item) {
                return (item.cargo_pt || 'Nova experiência') + (item.instituicao ? ' — ' + item.instituicao : '');
            },
            createEmpty: function () {
                return { cargo_pt: '', cargo_es: '', instituicao: '', situacao_pt: '', situacao_es: '', visivel: true };
            },
            renderFields: function (body, item) {
                body.innerHTML =
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Cargo (português)</label>' +
                            '<input type="text" data-k="cargo_pt" value="' + esc(item.cargo_pt) + '" />' +
                            '<span class="field-hint">Ex.: Coordenador da UTI Neonatal</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Cargo (espanhol)</label>' +
                            '<input type="text" data-k="cargo_es" value="' + esc(item.cargo_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label>Instituição</label>' +
                        '<input type="text" data-k="instituicao" value="' + esc(item.instituicao) + '" />' +
                        '<span class="field-hint">Ex.: Hospital Estadual Mario Covas</span>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Etiqueta (português)</label>' +
                            '<input type="text" data-k="situacao_pt" value="' + esc(item.situacao_pt) + '" />' +
                            '<span class="field-hint">Ex.: Atualmente. Deixe vazio para não mostrar etiqueta.</span>' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Etiqueta (espanhol)</label>' +
                            '<input type="text" data-k="situacao_es" value="' + esc(item.situacao_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>';
                ['cargo_pt', 'cargo_es', 'instituicao', 'situacao_pt', 'situacao_es'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('experiencias', state.experiencias, function (item, ordem) {
                    return {
                        ordem: ordem,
                        cargo_pt: item.cargo_pt || '',
                        cargo_es: item.cargo_es || '',
                        instituicao: item.instituicao || '',
                        situacao_pt: item.situacao_pt || '',
                        situacao_es: item.situacao_es || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 6. Links (livres, sem lista fechada)
    function renderLinksTab() {
        renderListTab({
            title: '6. Links',
            subtitle: 'Crie qualquer link extra (agendamento, artigos, aulas, redes, consultório) com ícone e título próprios.',
            addLabel: 'Adicionar link',
            items: state.links,
            summary: function (item) {
                return (item.rotulo_pt || 'Novo link') + (item.valor_pt ? ' — ' + item.valor_pt : '');
            },
            createEmpty: function () {
                return { tipo: 'link', icone: 'fas fa-link', rotulo_pt: '', rotulo_es: '', valor_pt: '', valor_es: '', url: '', visivel: true };
            },
            renderFields: function (body, item, idx, redraw) {
                const iconButtons = ICON_CHOICES.map(function (ic) {
                    return '<button type="button" class="icon-choice' + (item.icone === ic.cls ? ' selected' : '') + '" data-ic="' + esc(ic.cls) + '" title="' + esc(ic.label) + '"><i class="' + esc(ic.cls) + '"></i></button>';
                }).join('');

                body.innerHTML =
                    '<div class="field">' +
                        '<label>Escolha o ícone</label>' +
                        '<div class="icon-picker-grid">' + iconButtons + '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Tipo (texto livre)</label>' +
                            '<input type="text" data-k="tipo" value="' + esc(item.tipo) + '" placeholder="Ex.: agendamento, artigo, canal" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Classe do ícone</label>' +
                            '<input type="text" data-k="icone" value="' + esc(item.icone) + '" />' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Rótulo (português)</label>' +
                            '<input type="text" data-k="rotulo_pt" value="' + esc(item.rotulo_pt) + '" placeholder="Ex.: Agendar consulta" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Rótulo (espanhol)</label>' +
                            '<input type="text" data-k="rotulo_es" value="' + esc(item.rotulo_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Texto em destaque (português)</label>' +
                            '<input type="text" data-k="valor_pt" value="' + esc(item.valor_pt) + '" placeholder="Ex.: Doctoralia / Clique aqui" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Texto em destaque (espanhol)</label>' +
                            '<input type="text" data-k="valor_es" value="' + esc(item.valor_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="field">' +
                        '<label>URL de destino</label>' +
                        '<input type="url" data-k="url" value="' + esc(item.url) + '" placeholder="https://..." />' +
                        '<span class="field-hint">Links começando com mailto:, tel: ou https://</span>' +
                    '</div>';

                body.querySelectorAll('.icon-choice').forEach(function (btn) {
                    btn.addEventListener('click', function () {
                        item.icone = btn.dataset.ic;
                        redraw();
                    });
                });
                ['tipo', 'icone', 'rotulo_pt', 'rotulo_es', 'valor_pt', 'valor_es', 'url'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('links', state.links, function (item, ordem) {
                    return {
                        ordem: ordem,
                        tipo: item.tipo || 'link',
                        icone: item.icone || 'fas fa-link',
                        rotulo_pt: item.rotulo_pt || '',
                        rotulo_es: item.rotulo_es || '',
                        valor_pt: item.valor_pt || '',
                        valor_es: item.valor_es || '',
                        url: item.url || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 7. Galeria de fotos
    function renderFotosTab() {
        renderListTab({
            title: '7. Fotos',
            subtitle: 'Adicione fotos de palestras, consultório ou eventos para exibir na galeria do cartão.',
            addLabel: 'Adicionar foto',
            items: state.fotos,
            summary: function (item, idx) { return item.legenda_pt || 'Foto ' + (idx + 1); },
            createEmpty: function () { return { url: '', storage_path: '', legenda_pt: '', legenda_es: '', visivel: true }; },
            renderFields: function (body, item, idx, redraw) {
                body.innerHTML =
                    '<div class="upload-box">' +
                        '<img class="preview-rect" src="' + esc(item.url || '') + '" alt="Prévia da foto" />' +
                        '<div class="upload-controls">' +
                            '<div class="upload-btn-row">' +
                                '<input type="file" accept="image/*" class="hidden" data-file />' +
                                '<button type="button" class="btn btn-secondary" data-up-btn><i class="fas fa-upload" aria-hidden="true"></i> Enviar foto</button>' +
                            '</div>' +
                            '<input type="url" data-k="url" value="' + esc(item.url) + '" placeholder="https://..." />' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Legenda (português)</label>' +
                            '<input type="text" data-k="legenda_pt" value="' + esc(item.legenda_pt) + '" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Legenda (espanhol)</label>' +
                            '<input type="text" data-k="legenda_es" value="' + esc(item.legenda_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>';

                const fileInput = body.querySelector('[data-file]');
                body.querySelector('[data-up-btn]').addEventListener('click', function () { fileInput.click(); });
                fileInput.addEventListener('change', async function () {
                    if (!fileInput.files || !fileInput.files[0]) return;
                    try {
                        showGlobalStatus('success', 'Enviando foto…');
                        const uploaded = await uploadToStorage('fotos', fileInput.files[0], 'galeria');
                        item.url = uploaded.url;
                        item.storage_path = uploaded.path;
                        showGlobalStatus('success', 'Foto enviada! Clique em "Salvar" para gravar.');
                        redraw();
                    } catch (err) {
                        showGlobalStatus('error', 'Erro ao enviar foto: ' + err.message);
                    }
                });

                ['url', 'legenda_pt', 'legenda_es'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('fotos', state.fotos, function (item, ordem) {
                    return {
                        ordem: ordem,
                        url: item.url || '',
                        storage_path: item.storage_path || '',
                        legenda_pt: item.legenda_pt || '',
                        legenda_es: item.legenda_es || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 8. Arquivos e documentos
    function renderArquivosTab() {
        renderListTab({
            title: '8. Arquivos',
            subtitle: 'Envie currículo em PDF, artigos, certificados ou apresentações para download em um clique.',
            addLabel: 'Adicionar arquivo',
            items: state.arquivos,
            summary: function (item) { return item.titulo_pt || item.nome_arquivo || 'Novo arquivo'; },
            createEmpty: function () {
                return { titulo_pt: '', titulo_es: '', descricao_pt: '', descricao_es: '', url: '', storage_path: '', nome_arquivo: '', tipo_mime: '', visivel: true };
            },
            renderFields: function (body, item, idx, redraw) {
                body.innerHTML =
                    '<div class="upload-box">' +
                        '<div class="upload-controls">' +
                            '<div class="upload-btn-row">' +
                                '<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*" class="hidden" data-file />' +
                                '<button type="button" class="btn btn-secondary" data-up-btn><i class="fas fa-file-upload" aria-hidden="true"></i> Enviar arquivo (PDF, DOC, etc.)</button>' +
                                (item.nome_arquivo ? '<span class="user-badge">' + esc(item.nome_arquivo) + '</span>' : '') +
                            '</div>' +
                            '<input type="url" data-k="url" value="' + esc(item.url) + '" placeholder="https://..." />' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Título (português)</label>' +
                            '<input type="text" data-k="titulo_pt" value="' + esc(item.titulo_pt) + '" placeholder="Ex.: Currículo completo (PDF)" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Título (espanhol)</label>' +
                            '<input type="text" data-k="titulo_es" value="' + esc(item.titulo_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="form-grid-2">' +
                        '<div class="field">' +
                            '<label>Descrição (português)</label>' +
                            '<input type="text" data-k="descricao_pt" value="' + esc(item.descricao_pt) + '" placeholder="Opcional" />' +
                        '</div>' +
                        '<div class="field">' +
                            '<label>Descrição (espanhol)</label>' +
                            '<input type="text" data-k="descricao_es" value="' + esc(item.descricao_es) + '" />' +
                            '<span class="field-hint">Deixe vazio para repetir o português.</span>' +
                        '</div>' +
                    '</div>';

                const fileInput = body.querySelector('[data-file]');
                body.querySelector('[data-up-btn]').addEventListener('click', function () { fileInput.click(); });
                fileInput.addEventListener('change', async function () {
                    if (!fileInput.files || !fileInput.files[0]) return;
                    const file = fileInput.files[0];
                    try {
                        showGlobalStatus('success', 'Enviando arquivo…');
                        const uploaded = await uploadToStorage('arquivos', file, 'docs');
                        item.url = uploaded.url;
                        item.storage_path = uploaded.path;
                        item.nome_arquivo = file.name;
                        item.tipo_mime = file.type || '';
                        if (!item.titulo_pt) item.titulo_pt = file.name.replace(/\.[^.]+$/, '');
                        showGlobalStatus('success', 'Arquivo enviado! Clique em "Salvar" para publicar.');
                        redraw();
                    } catch (err) {
                        showGlobalStatus('error', 'Erro ao enviar arquivo: ' + err.message);
                    }
                });

                ['url', 'titulo_pt', 'titulo_es', 'descricao_pt', 'descricao_es'].forEach(function (k) {
                    body.querySelector('[data-k="' + k + '"]').addEventListener('input', function (e) {
                        item[k] = e.target.value;
                    });
                });
            },
            onSave: function () {
                return syncTableList('arquivos', state.arquivos, function (item, ordem) {
                    return {
                        ordem: ordem,
                        titulo_pt: item.titulo_pt || '',
                        titulo_es: item.titulo_es || '',
                        descricao_pt: item.descricao_pt || '',
                        descricao_es: item.descricao_es || '',
                        url: item.url || '',
                        storage_path: item.storage_path || '',
                        nome_arquivo: item.nome_arquivo || '',
                        tipo_mime: item.tipo_mime || '',
                        visivel: item.visivel !== false
                    };
                });
            }
        });
    }

    // 9. Aparência e Seções
    function renderAparenciaTab() {
        const id = state.identidade;
        const secoes = state.secoes;

        tabContent.innerHTML =
            '<div class="panel-header">' +
                '<div><h2>9. Aparência e Seções</h2><p class="panel-subtitle">Cores do tema, ordem e visibilidade das seções, edição dos títulos e criação de seções livres.</p></div>' +
                '<button type="button" class="btn btn-primary" id="save-ap-top"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>' +
            '<div class="sub-heading">Cores do tema</div>' +
            '<div class="color-grid">' +
                '<label class="color-field"><input type="color" id="c-prim" value="' + esc(id.cor_primaria || DEFAULT_COLORS.cor_primaria) + '" /> <span>Cor principal</span></label>' +
                '<label class="color-field"><input type="color" id="c-sec" value="' + esc(id.cor_secundaria || DEFAULT_COLORS.cor_secundaria) + '" /> <span>Cor secundária</span></label>' +
                '<label class="color-field"><input type="color" id="c-fundo" value="' + esc(id.cor_fundo || DEFAULT_COLORS.cor_fundo) + '" /> <span>Cor de fundo</span></label>' +
                '<label class="color-field"><input type="color" id="c-texto" value="' + esc(id.cor_texto || DEFAULT_COLORS.cor_texto) + '" /> <span>Cor do texto</span></label>' +
            '</div>' +
            '<div style="margin-bottom:22px;"><button type="button" id="reset-colors-btn" class="btn btn-secondary"><i class="fas fa-undo" aria-hidden="true"></i> Restaurar cores padrão</button></div>' +
            '<div class="sub-heading">Seções do cartão (reordenar, editar títulos e mostrar/esconder)</div>' +
            '<div id="secoes-list" class="items-list"></div>' +
            '<div class="panel-footer">' +
                '<button type="button" class="btn btn-secondary" id="add-secao-btn"><i class="fas fa-plus" aria-hidden="true"></i> Adicionar seção livre</button>' +
                '<button type="button" class="btn btn-primary" id="save-ap-bottom"><i class="fas fa-save" aria-hidden="true"></i> Salvar</button>' +
            '</div>';

        document.getElementById('reset-colors-btn').addEventListener('click', function () {
            document.getElementById('c-prim').value = DEFAULT_COLORS.cor_primaria;
            document.getElementById('c-sec').value = DEFAULT_COLORS.cor_secundaria;
            document.getElementById('c-fundo').value = DEFAULT_COLORS.cor_fundo;
            document.getElementById('c-texto').value = DEFAULT_COLORS.cor_texto;
        });

        const secoesList = document.getElementById('secoes-list');
        function drawSecoes() {
            secoesList.innerHTML = '';
            secoes.forEach(function (sec, idx) {
                const card = document.createElement('div');
                card.className = 'item-card' + (sec._open ? '' : ' collapsed') + (sec.visivel === false ? ' is-hidden-item' : '');

                const header = document.createElement('div');
                header.className = 'item-card-header';

                const titleWrap = document.createElement('div');
                titleWrap.className = 'item-card-title';
                titleWrap.innerHTML =
                    '<i class="fas ' + (sec._open ? 'fa-chevron-down' : 'fa-chevron-right') + '" aria-hidden="true"></i>' +
                    '<i class="' + esc(sec.icone || 'fas fa-layer-group') + '" aria-hidden="true"></i>' +
                    '<span class="item-card-summary">' + esc(sec.titulo_pt || 'Nova seção') + (sec.tipo === 'custom' ? ' (Livre)' : '') + '</span>' +
                    (sec.visivel === false ? '<span class="badge-hidden">Oculta</span>' : '');
                titleWrap.addEventListener('click', function () {
                    sec._open = !sec._open;
                    drawSecoes();
                });

                const actions = document.createElement('div');
                actions.className = 'item-card-actions';

                const visBtn = document.createElement('button');
                visBtn.type = 'button';
                visBtn.className = 'btn-icon';
                visBtn.title = sec.visivel === false ? 'Mostrar seção' : 'Esconder seção';
                visBtn.innerHTML = '<i class="fas ' + (sec.visivel === false ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
                visBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    sec.visivel = sec.visivel === false;
                    drawSecoes();
                });

                const upBtn = document.createElement('button');
                upBtn.type = 'button';
                upBtn.className = 'btn-icon';
                upBtn.disabled = idx === 0;
                upBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
                upBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    moveItem(secoes, idx, -1);
                    drawSecoes();
                });

                const downBtn = document.createElement('button');
                downBtn.type = 'button';
                downBtn.className = 'btn-icon';
                downBtn.disabled = idx === secoes.length - 1;
                downBtn.innerHTML = '<i class="fas fa-arrow-down"></i>';
                downBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    moveItem(secoes, idx, 1);
                    drawSecoes();
                });

                actions.appendChild(visBtn);
                actions.appendChild(upBtn);
                actions.appendChild(downBtn);

                if (sec.tipo === 'custom') {
                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'btn-icon danger';
                    delBtn.title = 'Remover seção livre';
                    delBtn.innerHTML = '<i class="fas fa-times"></i>';
                    delBtn.addEventListener('click', function (e) {
                        e.stopPropagation();
                        secoes.splice(idx, 1);
                        drawSecoes();
                    });
                    actions.appendChild(delBtn);
                }

                header.appendChild(titleWrap);
                header.appendChild(actions);

                const body = document.createElement('div');
                body.className = 'item-card-body';

                let customHtml = '';
                if (sec.tipo === 'custom') {
                    customHtml =
                        '<div class="form-grid-2">' +
                            '<div class="field"><label>Texto da seção (português)</label><textarea data-k="conteudo_pt">' + esc(sec.conteudo_pt) + '</textarea></div>' +
                            '<div class="field"><label>Texto da seção (espanhol)</label><textarea data-k="conteudo_es">' + esc(sec.conteudo_es) + '</textarea><span class="field-hint">Deixe vazio para repetir o português.</span></div>' +
                        '</div>' +
                        '<div class="form-grid-2">' +
                            '<div class="field"><label>Texto do botão/link (português)</label><input type="text" data-k="link_texto_pt" value="' + esc(sec.link_texto_pt) + '" placeholder="Opcional" /></div>' +
                            '<div class="field"><label>Texto do botão/link (espanhol)</label><input type="text" data-k="link_texto_es" value="' + esc(sec.link_texto_es) + '" /></div>' +
                        '</div>' +
                        '<div class="field"><label>URL do link (opcional)</label><input type="url" data-k="link_url" value="' + esc(sec.link_url) + '" placeholder="https://..." /></div>';
                }

                body.innerHTML =
                    '<div class="form-grid-2">' +
                        '<div class="field"><label>Título da seção (português)</label><input type="text" data-k="titulo_pt" value="' + esc(sec.titulo_pt) + '" /></div>' +
                        '<div class="field"><label>Título da seção (espanhol)</label><input type="text" data-k="titulo_es" value="' + esc(sec.titulo_es) + '" /><span class="field-hint">Deixe vazio para repetir o português.</span></div>' +
                    '</div>' +
                    '<div class="field"><label>Ícone (classe Font Awesome)</label><input type="text" data-k="icone" value="' + esc(sec.icone) + '" /></div>' +
                    customHtml;

                body.querySelectorAll('[data-k]').forEach(function (el) {
                    el.addEventListener('input', function (e) {
                        sec[e.target.dataset.k] = e.target.value;
                    });
                });

                card.appendChild(header);
                card.appendChild(body);
                secoesList.appendChild(card);
            });
        }

        drawSecoes();

        document.getElementById('add-secao-btn').addEventListener('click', function () {
            secoes.push({
                chave: 'custom_' + Date.now(),
                tipo: 'custom',
                titulo_pt: 'Nova seção',
                titulo_es: '',
                icone: 'fas fa-star',
                visivel: true,
                conteudo_pt: '',
                conteudo_es: '',
                link_texto_pt: '',
                link_texto_es: '',
                link_url: '',
                _open: true
            });
            drawSecoes();
        });

        async function saveAparencia() {
            const topBtn = document.getElementById('save-ap-top');
            const botBtn = document.getElementById('save-ap-bottom');
            topBtn.disabled = true;
            botBtn.disabled = true;
            showGlobalStatus(null, '');
            try {
                const colors = {
                    cor_primaria: document.getElementById('c-prim').value,
                    cor_secundaria: document.getElementById('c-sec').value,
                    cor_fundo: document.getElementById('c-fundo').value,
                    cor_texto: document.getElementById('c-texto').value
                };
                const { data: savedId, error: idErr } = await client.from('identidade').update(colors).eq('id', 1).select().single();
                if (idErr) throw idErr;
                state.identidade = savedId;

                await syncTableList('secoes', secoes, function (sec, ordem) {
                    return {
                        chave: sec.chave || ('custom_' + Date.now() + '_' + ordem),
                        tipo: sec.tipo === 'builtin' ? 'builtin' : 'custom',
                        ordem: ordem,
                        titulo_pt: sec.titulo_pt || '',
                        titulo_es: sec.titulo_es || '',
                        icone: sec.icone || 'fas fa-layer-group',
                        visivel: sec.visivel !== false,
                        conteudo_pt: sec.conteudo_pt || '',
                        conteudo_es: sec.conteudo_es || '',
                        link_texto_pt: sec.link_texto_pt || '',
                        link_texto_es: sec.link_texto_es || '',
                        link_url: sec.link_url || ''
                    };
                });

                showGlobalStatus('success', 'Aparência e seções salvas com sucesso! O site já está atualizado.');
                drawSecoes();
            } catch (err) {
                showGlobalStatus('error', 'Erro ao salvar: ' + err.message);
            } finally {
                topBtn.disabled = false;
                botBtn.disabled = false;
            }
        }

        document.getElementById('save-ap-top').addEventListener('click', saveAparencia);
        document.getElementById('save-ap-bottom').addEventListener('click', saveAparencia);
    }

    function renderActiveTab() {
        if (state.activeTab === 'identidade') renderIdentidadeTab();
        else if (state.activeTab === 'resumo') renderResumoTab();
        else if (state.activeTab === 'contatos') renderContatosTab();
        else if (state.activeTab === 'formacao') renderFormacaoTab();
        else if (state.activeTab === 'experiencias') renderExperienciasTab();
        else if (state.activeTab === 'links') renderLinksTab();
        else if (state.activeTab === 'fotos') renderFotosTab();
        else if (state.activeTab === 'arquivos') renderArquivosTab();
        else if (state.activeTab === 'aparencia') renderAparenciaTab();
    }
})();
