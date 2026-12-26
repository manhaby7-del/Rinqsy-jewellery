(() => {
    const isFullPage = document.body.dataset.page === 'chatbot';
    const storageKeys = {
        age: 'rinqsy-chat-age-confirmed',
        conversation: 'rinqsy-chat-conversation-id',
        messages: 'rinqsy-chat-messages'
    };
    const maxInputLength = 1000;
    const quickQuestions = [
        ['Explore Jewellery', 'Show me the jewellery collection'],
        ['New Arrivals', 'Show me new arrivals'],
        ['Best Sellers', 'Show me best sellers'],
        ['Find Earrings', 'Show me earrings'],
        ['Explore Necklaces', 'Show me necklaces'],
        ['Find Bracelets', 'Show me bracelets'],
        ['Explore Rings', 'Show me rings'],
        ['Luxury Watches', 'Show me luxury watches'],
        ['Delivery Information', 'How much is delivery and where do you deliver?'],
        ['Payment Methods', 'What payment methods do you accept?'],
        ['Track My Order', 'How can I track my order?'],
        ['Contact Customer Support', 'How can I contact Rinqsy customer support?']
    ];
    const state = {
        ageConfirmed: readStorage(storageKeys.age) === 'yes',
        conversationId: readStorage(storageKeys.conversation),
        messages: readMessages(),
        sources: new Set(),
        configured: false,
        statusMessage: 'Checking chat setup…',
        statusType: 'loading',
        pending: false,
        showAllSuggestions: false,
        feedbackSubmitted: false
    };

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/css/chatbot.css';
    document.head.append(css);

    function readStorage(key) {
        try {
            return sessionStorage.getItem(key);
        } catch (error) {
            console.warn('Chat session storage is unavailable:', error.name || 'UNKNOWN_ERROR');
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            if (value === null) sessionStorage.removeItem(key);
            else sessionStorage.setItem(key, value);
        } catch (error) {
            console.warn('Chat session could not be saved in this tab:', error.name || 'UNKNOWN_ERROR');
        }
    }

    function readMessages() {
        const saved = readStorage(storageKeys.messages);
        if (!saved) return [];
        try {
            const parsed = JSON.parse(saved);
            return Array.isArray(parsed)
                ? parsed.filter(item =>
                    item && ['user', 'assistant', 'error'].includes(item.role) &&
                    typeof item.text === 'string'
                ).slice(-40)
                : [];
        } catch (error) {
            console.warn('Saved chat transcript could not be read:', error.name || 'INVALID_TRANSCRIPT');
            return [];
        }
    }

    function saveMessages() {
        writeStorage(storageKeys.messages, JSON.stringify(state.messages.slice(-40)));
        writeStorage(storageKeys.conversation, state.conversationId);
    }

    function mount() {
        const host = isFullPage ? document.querySelector('#chatbot-fullpage') : document.body;
        if (!host) return;

        const root = document.createElement('div');
        root.className = isFullPage ? 'rinqsy-chat-page-app' : 'rinqsy-chat-root';
        root.innerHTML = `${isFullPage ? '' : '<button class="rinqsy-chat-launcher" type="button" aria-label="Open Rinqsy AI assistant" aria-expanded="false" title="Chat with Rinqsy Assistant"><img src="assets/images/rinqsy-chatbot-emblem.png" alt="" aria-hidden="true"></button>'}
            <section class="rinqsy-chat-window${isFullPage ? ' rinqsy-chat-window--page' : ''}" aria-label="Rinqsy AI assistant" ${isFullPage ? '' : 'role="dialog" aria-modal="false" hidden'}>
                <header class="rinqsy-chat-header">
                    <div class="rinqsy-chat-brand">
                        <img class="rinqsy-chat-logo" src="assets/images/rinqsy-chatbot-emblem.png" alt="" aria-hidden="true">
                        <div><strong>Rinqsy Assistant</strong><small>AI Assistant · 18+</small></div>
                    </div>
                    <div class="rinqsy-chat-header-actions">
                        <button class="rinqsy-chat-clear" type="button" aria-label="Clear conversation">Clear</button>
                        ${isFullPage ? '' : `
                            <button class="rinqsy-chat-minimize" type="button" aria-label="Minimize chat">−</button>
                            <button class="rinqsy-chat-maximize" type="button" aria-label="Open full-page chat">□</button>
                            <button class="rinqsy-chat-close" type="button" aria-label="Close chat">×</button>`}
                    </div>
                </header>
                <div class="rinqsy-chat-status" role="status" aria-live="polite"></div>
                <div class="rinqsy-chat-body">
                    <div class="rinqsy-chat-age-gate" hidden>
                        <img class="rinqsy-chat-logo" src="assets/images/rinqsy-chatbot-emblem.png" alt="" aria-hidden="true">
                        <h2>Welcome to Rinqsy</h2>
                        <p>This AI chat is intended for adults aged 18 and over. Confirm your age to continue. This is a self-declaration, not identity verification.</p>
                        <p class="rinqsy-chat-privacy">Messages are processed by Google Gemini to generate replies. Avoid sharing sensitive or personal information.</p>
                        <div class="rinqsy-chat-age-actions">
                            <button class="rinqsy-chat-confirm btn btn-gold" type="button">I confirm I am 18 or older</button>
                            <button class="rinqsy-chat-decline" type="button">I am under 18</button>
                        </div>
                    </div>
                    <div class="rinqsy-chat-welcome" hidden>
                        <img class="rinqsy-chat-logo" src="assets/images/rinqsy-chatbot-emblem.png" alt="" aria-hidden="true">
                        <h2>Welcome to Rinqsy Jewellery! ✨</h2>
                        <p>I’m your personal jewellery shopping assistant. I can help you discover beautiful jewellery, find your favourite pieces and answer your shopping questions.</p>
                        <strong class="rinqsy-chat-welcome-question">How can I help you today?</strong>
                        <div class="rinqsy-chat-suggestions" aria-label="Suggested questions"></div>
                        <p class="rinqsy-chat-privacy">Your current chat stays in this browser tab and temporary server memory. Google processes messages under the applicable Gemini API terms.</p>
                    </div>
                    <div class="rinqsy-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
                </div>
                <form class="rinqsy-chat-form">
                    <label class="rinqsy-chat-sr-only" for="rinqsy-chat-input">Your message</label>
                    <textarea id="rinqsy-chat-input" rows="1" maxlength="${maxInputLength}" placeholder="Ask Rinqsy a question…" aria-describedby="rinqsy-chat-input-help"></textarea>
                    <button class="rinqsy-chat-send btn btn-gold" type="submit" aria-label="Send message">Send</button>
                    <small id="rinqsy-chat-input-help" class="rinqsy-chat-form-note">Enter to send · Shift+Enter for a new line</small>
                </form>
            </section>`;
        host.append(root);
        bind(root);
        render(root);
        refreshStatus(root);
    }

    function bind(root) {
        const panel = root.querySelector('.rinqsy-chat-window');
        const launcher = root.querySelector('.rinqsy-chat-launcher');
        const input = root.querySelector('#rinqsy-chat-input');
        const form = root.querySelector('.rinqsy-chat-form');

        launcher?.addEventListener('click', () => openPanel(root));
        root.querySelector('.rinqsy-chat-close')?.addEventListener('click', () => closePanel(root));
        root.querySelector('.rinqsy-chat-minimize')?.addEventListener('click', () => closePanel(root));
        root.querySelector('.rinqsy-chat-maximize')?.addEventListener('click', () => {
            saveMessages();
            location.href = '/chatbot.html';
        });
        root.querySelector('.rinqsy-chat-confirm')?.addEventListener('click', () => {
            state.ageConfirmed = true;
            writeStorage(storageKeys.age, 'yes');
            render(root);
            if (state.configured) input?.focus();
        });
        root.querySelector('.rinqsy-chat-decline')?.addEventListener('click', () => {
            const gate = root.querySelector('.rinqsy-chat-age-gate');
            gate.replaceChildren();
            const message = document.createElement('p');
            message.textContent = 'This AI chat is unavailable to users under 18. For store enquiries, email support_rinqsy@gmail.com or call +92 332 2958298.';
            gate.append(message);
        });
        root.querySelector('.rinqsy-chat-clear')?.addEventListener('click', () => clearConversation(root));
        root.querySelector('.rinqsy-chat-suggestions')?.addEventListener('click', event => {
            const button = event.target.closest('button[data-question]');
            if (button) sendMessage(root, button.dataset.question);
            const more = event.target.closest('button[data-suggestions-more]');
            if (more) {
                state.showAllSuggestions = !state.showAllSuggestions;
                render(root);
            }
        });
        root.querySelector('.rinqsy-chat-messages')?.addEventListener('click', event => {
            const retry = event.target.closest('button[data-retry]');
            if (retry) retryMessage(root, Number(retry.dataset.retry));
            const copy = event.target.closest('button[data-copy]');
            if (copy) copyMessage(root, Number(copy.dataset.copy));
            const feedbackRating = event.target.closest('button[data-feedback-rating]');
            if (feedbackRating) {
                const form = root.querySelector('.rinqsy-chat-feedback');
                form?.querySelectorAll('[data-feedback-rating]').forEach(button =>
                    button.classList.toggle('is-selected', button === feedbackRating)
                );
                form.dataset.rating = feedbackRating.dataset.feedbackRating;
            }
        });
        input?.addEventListener('input', () => {
            input.style.height = 'auto';
            input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
            updateSendButton(root);
        });
        input?.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                form.requestSubmit();
            }
        });
        form?.addEventListener('submit', event => {
            event.preventDefault();
            sendMessage(root, input.value);
        });
        root.addEventListener('submit', event => {
            if (event.target.matches('.rinqsy-chat-feedback')) {
                event.preventDefault();
                submitFeedback(root, event.target);
            }
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && panel && !panel.hidden && !isFullPage) closePanel(root);
        });
    }

    function openPanel(root) {
        const panel = root.querySelector('.rinqsy-chat-window');
        panel.hidden = false;
        root.querySelector('.rinqsy-chat-launcher')?.setAttribute('aria-expanded', 'true');
        render(root);
        const target = state.ageConfirmed && state.configured
            ? root.querySelector('#rinqsy-chat-input')
            : root.querySelector('.rinqsy-chat-confirm');
        target?.focus();
    }

    function closePanel(root) {
        root.querySelector('.rinqsy-chat-window').hidden = true;
        root.querySelector('.rinqsy-chat-launcher')?.setAttribute('aria-expanded', 'false');
        root.querySelector('.rinqsy-chat-launcher')?.focus();
    }

    async function refreshStatus(root) {
        try {
            const response = await fetch('/api/chat/status', { headers: { Accept: 'application/json' } });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.error || 'Chat status unavailable');
            state.configured = result.configured === true;
            state.statusType = state.configured
                ? 'ready'
                : result.knowledgeAvailable === false && result.providerConfigured
                    ? 'knowledge'
                    : 'setup';
            state.statusMessage = state.statusType === 'ready'
                ? 'AI provider configured'
                : state.statusType === 'knowledge'
                    ? 'Store information unavailable'
                    : 'AI chat setup required';
            state.sources = new Set((result.sources || [])
                .filter(source => typeof source.path === 'string')
                .map(source => source.path.split('?')[0]));
        } catch (error) {
            state.configured = false;
            state.statusType = 'unavailable';
            state.statusMessage = 'Chat service unavailable';
            console.warn('Chat status check failed:', error.name || 'SERVICE_UNAVAILABLE');
        }
        render(root);
    }

    function render(root) {
        const gate = root.querySelector('.rinqsy-chat-age-gate');
        const welcome = root.querySelector('.rinqsy-chat-welcome');
        const log = root.querySelector('.rinqsy-chat-messages');
        const status = root.querySelector('.rinqsy-chat-status');
        gate.hidden = state.ageConfirmed;
        welcome.hidden = !state.ageConfirmed || state.messages.length > 0;
        log.hidden = !state.ageConfirmed || state.messages.length === 0;
        status.textContent = state.statusMessage;
        status.classList.toggle('is-ready', state.configured);
        status.classList.toggle('is-unavailable', !state.configured);
        const clearButton = root.querySelector('.rinqsy-chat-clear');
        if (clearButton) clearButton.disabled = state.pending;

        const suggestions = root.querySelector('.rinqsy-chat-suggestions');
        if (suggestions) {
            suggestions.replaceChildren();
            const visible = state.showAllSuggestions ? quickQuestions : quickQuestions.slice(0, 6);
            for (const [label, question] of visible) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.question = question;
                button.textContent = label;
                suggestions.append(button);
            }
            const more = document.createElement('button');
            more.type = 'button';
            more.className = 'rinqsy-chat-suggestions-more';
            more.dataset.suggestionsMore = 'true';
            more.textContent = state.showAllSuggestions ? 'Show fewer options' : 'View more options';
            suggestions.append(more);
        }
        suggestions?.querySelectorAll('button').forEach(button => {
            button.disabled = !state.configured || state.pending;
        });
        const setupNotice = welcome?.querySelector('.rinqsy-chat-setup-notice');
        if (welcome && state.ageConfirmed && !state.configured) {
            let currentSetupNotice = setupNotice;
            if (!currentSetupNotice) {
                currentSetupNotice = document.createElement('p');
                currentSetupNotice.className = 'rinqsy-chat-setup-notice';
                welcome.append(currentSetupNotice);
            }
            currentSetupNotice.textContent = state.statusType === 'unavailable'
                ? 'The chat service cannot be reached right now. Please refresh later or contact support.'
                : state.statusType === 'knowledge'
                    ? 'Store information for chat is temporarily unavailable. Please contact support.'
                    : 'The AI chat is not configured right now. Please email support_rinqsy@gmail.com or call +92 332 2958298 for help.';
        } else {
            setupNotice?.remove();
        }

        log.replaceChildren();
        state.messages.forEach((message, index) => {
            const bubble = document.createElement('article');
            bubble.className = `rinqsy-chat-message rinqsy-chat-message--${message.role}`;
            bubble.dir = /[\u0590-\u08ff]/.test(message.text) ? 'rtl' : 'auto';
            const content = document.createElement('div');
            content.className = 'rinqsy-chat-message-content';
            if (message.role === 'assistant') renderMarkdown(content, message.text, state.sources);
            else content.textContent = message.text;
            bubble.append(content);

            if (message.role === 'assistant') {
                if (Array.isArray(message.products) && message.products.length) {
                    renderProductCards(bubble, message.products);
                }
                const copy = document.createElement('button');
                copy.type = 'button';
                copy.className = 'rinqsy-chat-copy';
                copy.dataset.copy = String(index);
                copy.textContent = 'Copy';
                copy.setAttribute('aria-label', 'Copy assistant response');
                bubble.append(copy);
            }
            if (message.role === 'error') {
                if (message.retryText && !['AI_NOT_CONFIGURED', 'CHAT_DAILY_LIMIT', 'MESSAGE_TOO_LONG'].includes(message.code)) {
                    const retry = document.createElement('button');
                    retry.type = 'button';
                    retry.className = 'rinqsy-chat-retry';
                    retry.dataset.retry = String(index);
                    retry.textContent = 'Retry';
                    bubble.append(retry);
                }
            }
            log.append(bubble);
        });

        let typing = root.querySelector('.rinqsy-chat-typing');
        if (state.pending) {
            if (!typing) {
                typing = document.createElement('div');
                typing.className = 'rinqsy-chat-typing';
                typing.setAttribute('role', 'status');
                typing.textContent = 'Rinqsy Assistant is thinking…';
                log.append(typing);
            }
        } else {
            typing?.remove();
        }
        renderFeedback(root, log);
        log.scrollTop = log.scrollHeight;
        const input = root.querySelector('#rinqsy-chat-input');
        if (input) input.disabled = !state.ageConfirmed || !state.configured || state.pending;
        updateSendButton(root);
    }

    function updateSendButton(root) {
        const input = root.querySelector('#rinqsy-chat-input');
        const send = root.querySelector('.rinqsy-chat-send');
        if (send) send.disabled = !state.ageConfirmed || !state.configured || state.pending || !input?.value.trim();
    }

    async function sendMessage(root, rawText, addToTranscript = true) {
        const input = root.querySelector('#rinqsy-chat-input');
        const message = String(rawText || '').trim();
        if (!message || state.pending || !state.ageConfirmed || !state.configured) return;
        if (message.length > maxInputLength) {
            addError(root, 'Please keep your message under 1,000 characters.', 'MESSAGE_TOO_LONG', message);
            return;
        }

        if (addToTranscript) state.messages.push({ role: 'user', text: message, time: Date.now() });
        if (input) {
            input.value = '';
            input.style.height = 'auto';
        }
        saveMessages();
        state.pending = true;
        render(root);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    message,
                    conversationId: state.conversationId,
                    adultConfirmed: state.ageConfirmed
                })
            });
            let result;
            try {
                result = await response.json();
            } catch {
                throw new Error('The chat service returned an invalid response. Please try again.');
            }
            if (!response.ok || !result.success) {
                const error = new Error(result.error || 'The assistant could not respond.');
                error.code = result.code || 'CHAT_REQUEST_FAILED';
                throw error;
            }
            state.conversationId = result.conversationId;
            state.sources = new Set((result.sources || [])
                .filter(source => typeof source.path === 'string')
                .map(source => source.path.split('?')[0]));
            state.messages.push({
                role: 'assistant',
                text: result.reply,
                products: Array.isArray(result.products) ? result.products : [],
                time: Date.now()
            });
            state.statusMessage = 'AI response received';
            state.statusType = 'ready';
        } catch (error) {
            if (error.code === 'AI_NOT_CONFIGURED') {
                state.configured = false;
                state.statusType = 'setup';
                state.statusMessage = 'AI chat setup required';
            } else if (error.code === 'AI_PROVIDER_UNAVAILABLE' || error.code === 'AI_TIMEOUT') {
                state.statusMessage = 'AI service unavailable';
            }
            const messageText = error.message.includes('Failed to fetch')
                ? 'The chat service cannot be reached right now. Check your connection and try again.'
                : error.message;
            state.messages.push({
                role: 'error',
                text: messageText,
                code: error.code || 'CHAT_REQUEST_FAILED',
                retryText: message,
                time: Date.now()
            });
        } finally {
            state.pending = false;
            saveMessages();
            render(root);
        }
    }

    function addError(root, text, code, retryText) {
        state.messages.push({ role: 'error', text, code, retryText, time: Date.now() });
        saveMessages();
        render(root);
    }

    async function retryMessage(root, index) {
        const errorMessage = state.messages[index];
        if (!errorMessage || errorMessage.role !== 'error' || state.pending) return;
        const startsNewConversation = errorMessage.code === 'CONVERSATION_EXPIRED';
        if (startsNewConversation) {
            state.conversationId = null;
            state.messages = [];
        } else {
            state.messages.splice(index, 1);
        }
        await sendMessage(root, errorMessage.retryText, startsNewConversation);
    }

    async function clearConversation(root) {
        const previousId = state.conversationId;
        state.messages = [];
        state.conversationId = null;
        state.feedbackSubmitted = false;
        saveMessages();
        render(root);
        if (!previousId) return;
        try {
            await fetch('/api/chat/clear', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversationId: previousId })
            });
        } catch (error) {
            console.warn('The server could not clear the expired chat session:', error.name || 'SERVICE_UNAVAILABLE');
        }
    }

    async function copyMessage(root, index) {
        const message = state.messages[index];
        if (!message || message.role !== 'assistant') return;
        try {
            await navigator.clipboard.writeText(message.text);
            state.statusMessage = 'Response copied';
        } catch (error) {
            state.statusMessage = 'Copy is unavailable in this browser';
            console.warn('Assistant response could not be copied:', error.name || 'CLIPBOARD_UNAVAILABLE');
        }
        root.querySelector('.rinqsy-chat-status').textContent = state.statusMessage;
    }

    function renderProductCards(container, products) {
        const grid = document.createElement('div');
        grid.className = 'rinqsy-chat-product-grid';
        for (const product of products) {
            if (!product || !product.id || !product.name) continue;
            const card = document.createElement('article');
            card.className = 'rinqsy-chat-product-card';
            const image = document.createElement('img');
            image.src = product.image || '';
            image.alt = product.name;
            image.loading = 'lazy';
            const details = document.createElement('div');
            details.className = 'rinqsy-chat-product-card-details';
            const name = document.createElement('strong');
            name.textContent = product.name;
            const price = document.createElement('span');
            price.className = 'rinqsy-chat-product-price';
            price.textContent = `Rs. ${Number(product.price).toLocaleString('en-PK')}`;
            if (product.oldPrice && product.oldPrice > product.price) {
                const oldPrice = document.createElement('s');
                oldPrice.textContent = `Rs. ${Number(product.oldPrice).toLocaleString('en-PK')}`;
                price.append(document.createTextNode('  '), oldPrice);
            }
            const availability = document.createElement('small');
            availability.textContent = product.stock > 0 ? 'Available in catalogue' : 'Availability not confirmed';
            const description = document.createElement('p');
            description.textContent = product.description || '';
            const link = document.createElement('a');
            link.href = `/product-details.html?id=${encodeURIComponent(product.id)}`;
            link.textContent = 'View Product';
            details.append(name, price, availability, description, link);
            card.append(image, details);
            grid.append(card);
        }
        if (grid.childElementCount) container.append(grid);
    }

    function renderFeedback(root, log) {
        if (state.feedbackSubmitted || !state.conversationId) return;
        const assistantCount = state.messages.filter(message => message.role === 'assistant').length;
        if (assistantCount < 2) return;

        const form = document.createElement('form');
        form.className = 'rinqsy-chat-feedback';
        form.dataset.rating = '';
        form.innerHTML = `
            <strong>How was your experience with Rinqsy Assistant?</strong>
            <div class="rinqsy-chat-feedback-ratings" aria-label="Customer experience rating">
                <button type="button" data-feedback-rating="very_helpful">Very helpful</button>
                <button type="button" data-feedback-rating="helpful">Helpful</button>
                <button type="button" data-feedback-rating="average">Average</button>
                <button type="button" data-feedback-rating="not_helpful">Not helpful</button>
                <button type="button" data-feedback-rating="poor">Poor</button>
            </div>
            <label>
                <span>Tell us how we can improve (optional)</span>
                <textarea name="comment" maxlength="1000" rows="2"></textarea>
            </label>
            <button class="rinqsy-chat-feedback-submit" type="submit">Send feedback</button>
        `;
        log.append(form);
    }

    async function submitFeedback(root, form) {
        const rating = form.dataset.rating;
        if (!rating) {
            root.querySelector('.rinqsy-chat-status').textContent = 'Please choose a rating.';
            return;
        }
        const comment = form.elements.comment?.value || '';
        try {
            const response = await fetch('/api/chat/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    conversationId: state.conversationId,
                    rating,
                    comment
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.error || 'Feedback could not be saved.');
            state.feedbackSubmitted = true;
            form.replaceChildren();
            const thanks = document.createElement('strong');
            thanks.textContent = 'Thank you — your feedback helps Rinqsy improve.';
            form.append(thanks);
        } catch (error) {
            root.querySelector('.rinqsy-chat-status').textContent =
                error.message || 'Feedback could not be saved right now.';
        }
    }

    function renderMarkdown(container, markdown, allowedPaths) {
        const lines = markdown.split(/\r?\n/);
        let index = 0;
        while (index < lines.length) {
            const line = lines[index];
            if (!line.trim()) {
                index += 1;
                continue;
            }
            if (/^\s*```/.test(line)) {
                const codeLines = [];
                index += 1;
                while (index < lines.length && !/^\s*```/.test(lines[index])) {
                    codeLines.push(lines[index]);
                    index += 1;
                }
                index += 1;
                const pre = document.createElement('pre');
                const code = document.createElement('code');
                code.textContent = codeLines.join('\n');
                pre.append(code);
                container.append(pre);
                continue;
            }
            if (line.includes('|') && index + 1 < lines.length &&
                lines[index + 1].includes('-') && /^[\s|:-]+$/.test(lines[index + 1])) {
                const table = document.createElement('table');
                const header = document.createElement('thead');
                const headerRow = document.createElement('tr');
                for (const cellText of parseTableRow(line)) {
                    const cell = document.createElement('th');
                    appendInline(cell, cellText, allowedPaths);
                    headerRow.append(cell);
                }
                header.append(headerRow);
                table.append(header);
                index += 2;
                const body = document.createElement('tbody');
                while (index < lines.length && lines[index].includes('|')) {
                    const row = document.createElement('tr');
                    for (const cellText of parseTableRow(lines[index])) {
                        const cell = document.createElement('td');
                        appendInline(cell, cellText, allowedPaths);
                        row.append(cell);
                    }
                    body.append(row);
                    index += 1;
                }
                table.append(body);
                container.append(table);
                continue;
            }
            const heading = line.match(/^\s{0,3}(#{1,4})\s+(.+)$/);
            if (heading) {
                const element = document.createElement(`h${Math.min(heading[1].length + 1, 5)}`);
                appendInline(element, heading[2], allowedPaths);
                container.append(element);
                index += 1;
                continue;
            }
            if (/^\s*[-*]\s+/.test(line)) {
                const list = document.createElement('ul');
                while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
                    const item = document.createElement('li');
                    appendInline(item, lines[index].replace(/^\s*[-*]\s+/, ''), allowedPaths);
                    list.append(item);
                    index += 1;
                }
                container.append(list);
                continue;
            }
            if (/^\s*\d+[.)]\s+/.test(line)) {
                const list = document.createElement('ol');
                while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
                    const item = document.createElement('li');
                    appendInline(item, lines[index].replace(/^\s*\d+[.)]\s+/, ''), allowedPaths);
                    list.append(item);
                    index += 1;
                }
                container.append(list);
                continue;
            }
            const paragraphLines = [line];
            index += 1;
            while (index < lines.length && lines[index].trim() &&
                !/^\s*```/.test(lines[index]) &&
                !/^\s{0,3}#{1,4}\s+/.test(lines[index]) &&
                !/^\s*[-*]\s+/.test(lines[index]) &&
                !/^\s*\d+[.)]\s+/.test(lines[index])) {
                paragraphLines.push(lines[index]);
                index += 1;
            }
            const paragraph = document.createElement('p');
            appendInline(paragraph, paragraphLines.join(' '), allowedPaths);
            container.append(paragraph);
        }
    }

    function parseTableRow(line) {
        return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
    }

    function appendInline(parent, text, allowedPaths) {
        const tokenPattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
        let cursor = 0;
        let match;
        while ((match = tokenPattern.exec(text))) {
            parent.append(document.createTextNode(text.slice(cursor, match.index)));
            const token = match[0];
            if (token.startsWith('[')) {
                const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
                const url = link && safeInternalUrl(link[2], allowedPaths);
                if (url) {
                    const anchor = document.createElement('a');
                    anchor.href = url.href;
                    anchor.textContent = link[1];
                    parent.append(anchor);
                } else if (link) {
                    parent.append(document.createTextNode(link[1]));
                }
            } else if (token.startsWith('**')) {
                const strong = document.createElement('strong');
                strong.textContent = token.slice(2, -2);
                parent.append(strong);
            } else if (token.startsWith('*')) {
                const emphasis = document.createElement('em');
                emphasis.textContent = token.slice(1, -1);
                parent.append(emphasis);
            } else {
                const code = document.createElement('code');
                code.textContent = token.slice(1, -1);
                parent.append(code);
            }
            cursor = match.index + token.length;
        }
        parent.append(document.createTextNode(text.slice(cursor)));
    }

    function safeInternalUrl(candidate, allowedPaths) {
        try {
            const url = new URL(candidate, location.origin);
            if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) return null;
            if (!allowedPaths.has(url.pathname)) return null;
            return url;
        } catch {
            return null;
        }
    }

    mount();
})();
