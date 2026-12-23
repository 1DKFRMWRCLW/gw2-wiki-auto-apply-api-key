// ==UserScript==
// @name         GW2 Wiki – Auto Apply API Key
// @namespace    GW2Wiki
// @version      1.0
// @description  Automatically applies saved API keys on Guild Wars 2 Wiki pages.
// @author       1DKFRMWRCLW
// @license      MIT
// @homepageURL  https://github.com/1DKFRMWRCLW/gw2-wiki-auto-apply-api-key
// @supportURL   https://github.com/1DKFRMWRCLW/gw2-wiki-auto-apply-api-key/issues
// @updateURL    https://raw.githubusercontent.com/1DKFRMWRCLW/gw2-wiki-auto-apply-api-key/main/gw2-wiki-auto-apply-api-key.user.js
// @downloadURL  https://raw.githubusercontent.com/1DKFRMWRCLW/gw2-wiki-auto-apply-api-key/main/gw2-wiki-auto-apply-api-key.user.js
// @match        https://wiki.guildwars2.com/wiki/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
    'use strict';

    const SCRIPT_NAME = GM_info.script.name;
    const COUNTDOWN_SECONDS = 5;
    const WIDGET_TIMEOUT_MS = 20000;

    const processedButtons = new WeakSet();

    function log(message) {
        console.log(`[${SCRIPT_NAME}] ${message}`);
    }

    function autoApply(widget) {
        const apiKey = widget.querySelector('input.apikey');

        const button = widget.querySelector(
            'input.find-button[type="button"][value="Apply"]'
        );

        if (!apiKey || !button) return;
        if (processedButtons.has(button)) return;
        if (button.disabled) return;

        processedButtons.add(button);

        if (!apiKey.value.trim()) {
            log('Skipped: no API key');
            return;
        }

        const originalCaption = button.value;
        const originalApiKey = apiKey.value;

        let remaining = COUNTDOWN_SECONDS;
        let timer = null;

        function stopCountdown(reason) {
            clearInterval(timer);

            button.value = originalCaption;

            button.removeEventListener('click', onButtonClick);
            apiKey.removeEventListener('input', onApiKeyInput);

            if (reason) {
                log(reason);
            }
        }

        function onButtonClick() {
            stopCountdown('Cancelled: button clicked');
        }

        function onApiKeyInput() {
            stopCountdown('Cancelled: API key edited');
        }

        button.addEventListener('click', onButtonClick);
        apiKey.addEventListener('input', onApiKeyInput);

        button.value = `${originalCaption} (${remaining})`;

        log(`Countdown started: ${remaining}s`);

        timer = setInterval(() => {
            if (!widget.isConnected ||
                !button.isConnected ||
                !apiKey.isConnected) {

                stopCountdown('Cancelled: widget removed');
                return;
            }

            if (button.disabled) {
                stopCountdown('Cancelled: button disabled');
                return;
            }

            if (!apiKey.value.trim()) {
                stopCountdown('Cancelled: empty API key');
                return;
            }

            if (apiKey.value !== originalApiKey) {
                stopCountdown('Cancelled: API key changed');
                return;
            }

            remaining--;

            if (remaining <= 0) {
                stopCountdown();
                button.click();

                log('Clicked');
            } else {
                button.value = `${originalCaption} (${remaining})`;
            }
        }, 1000);
    }

    function scanWidgets() {
        document.querySelectorAll('fieldset.widget')
            .forEach(autoApply);
    }

    const observer = new MutationObserver(scanWidgets);

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    setTimeout(() => {
        observer.disconnect();
    }, WIDGET_TIMEOUT_MS);

    scanWidgets();

})();
