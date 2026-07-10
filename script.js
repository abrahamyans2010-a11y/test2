// === CONFIGURATION ===
const TELEGRAM_BOT_TOKEN = '8833810727:AAGKv5rvzcrYk_PXf3K9wMhPf10f3C1Dmps';
const TELEGRAM_CHAT_ID = '7977812331';
const YOUR_IDRAM_ID = '123456789'; // <-- ԱՅՍՏԵՂ ԳՐԻՐ ՔՈ ԻԴՐԱՄԻ ՀԱՄԱՐԸ

let cart = [];
let savedPhone = "";

// DOM ELEMENTS
const cartPanel = document.getElementById('cart-panel');
const cartOpenBtn = document.getElementById('cart-open-btn');
const cartCloseBtn = document.getElementById('cart-close-btn');
const cartItemsContainer = document.getElementById('cart-items');
const cartCountElement = document.getElementById('cart-count');
const cartTotalPriceElement = document.getElementById('cart-total-price');
const checkoutBtn = document.getElementById('checkout-btn');
const paymentMethodSelect = document.getElementById('payment-method');

// STEPS ELEMENTS
const stepPhone = document.getElementById('step-phone');
const stepOrder = document.getElementById('step-order');
const nextStepBtn = document.getElementById('next-step-btn');
const backStepBtn = document.getElementById('back-step-btn');

// OPEN/CLOSE CART
cartOpenBtn.addEventListener('click', () => {
    cartPanel.classList.add('open');
    stepPhone.style.display = 'block';
    stepOrder.style.display = 'none';
});

cartCloseBtn.addEventListener('click', () => {
    cartPanel.classList.remove('open');
});

// STEP NAVIGATION
nextStepBtn.addEventListener('click', () => {
    const phoneInput = document.getElementById('user-phone').value.trim();
    if (phoneInput.length < 8) {
        alert("Խնդրում ենք մուտքագրել ճիշտ հեռախոսահամար");
        return;
    }
    savedPhone = phoneInput;
    
    stepPhone.style.display = 'none';
    stepOrder.style.display = 'flex';
});

backStepBtn.addEventListener('click', () => {
    stepOrder.style.display = 'none';
    stepPhone.style.display = 'block';
});

// UPDATE UI
function updateCartUI() {
    cartItemsContainer.innerHTML = '';
    
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.innerText = "Ավելացնել";
        btn.classList.remove('added');
    });

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="cart-empty-text">Զամբյուղը դատարկ է</p>';
        cartCountElement.innerText = '0';
        cartTotalPriceElement.innerText = '0 ֏';
        return;
    }

    let total = 0;
    let totalItems = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;
        totalItems += item.quantity;

        const productBtn = document.querySelector(`.add-to-cart-btn[data-id="${item.id}"]`);
        if (productBtn) {
            productBtn.innerText = `Ավելացված է (${item.quantity})`;
            productBtn.classList.add('added');
        }

        cartItemsContainer.innerHTML += `
            <div class="cart-item-row">
                <div class="cart-item-info">
                    <h4>${item.name} (x${item.quantity})</h4>
                    <span>${(item.price * item.quantity).toLocaleString()} ֏</span>
                </div>
                <button class="cart-item-remove" data-id="${item.id}">Հեռացնել</button>
            </div>`;
    });

    cartCountElement.innerText = totalItems;
    cartTotalPriceElement.innerText = total.toLocaleString() + ' ֏';
}

// ADD TO CART
document.querySelectorAll('.add-to-cart-btn').forEach(button => {
    button.addEventListener('click', (e) => {
        const id = parseInt(e.target.getAttribute('data-id'));
        const name = e.target.getAttribute('data-name');
        const price = parseInt(e.target.getAttribute('data-price'));

        const existingItem = cart.find(item => item.id === id);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ id, name, price, quantity: 1 });
        }

        updateCartUI();
    });
});

// REMOVE FROM CART
cartItemsContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('cart-item-remove')) {
        const id = parseInt(e.target.getAttribute('data-id'));
        cart = cart.filter(item => item.id !== id);
        updateCartUI();
    }
});

// CHECKOUT VIA TELEGRAM & REDIRECT TO PAYMENT
checkoutBtn.addEventListener('click', async () => {
    if (cart.length === 0) {
        alert("Ձեր զամբյուղը դատարկ է:");
        return;
    }

    const userName = document.getElementById('user-name').value.trim();
    const paymentMethod = paymentMethodSelect.value;

    if (!userName) {
        alert("Խնդրում ենք մուտքագրել Ձեր անունը");
        return;
    }

    let total = 0;
    let itemsText = "";
    cart.forEach(item => {
        itemsText += `• ${item.name} (x${item.quantity}) - ${(item.price * item.quantity).toLocaleString()} ֏\n`;
        total += item.price * item.quantity;
    });

    // 1. Պատրաստում ենք հաղորդագրությունը Telegram-ի համար
    let message = `🛒 *ՆՈՐ ՊԱՏՎԵՐ*\n`;
    message += `👤 *Անուն:* ${userName}\n`;
    message += `📞 *Հեռախոս:* ${savedPhone}\n`;
    message += `💳 *Վճարում:* ${paymentMethod === 'online' ? '💳 Առցանց (Idram/Քարտ)' : '💵 Կանխիկ'}\n\n`;
    message += `📦 *Ապրանքներ:*\n${itemsText}\n`;
    message += `💰 *Ընդհանուր գումար:* ${total.toLocaleString()} ֏`;

    try {
        // 2. Ուղարկում ենք Telegram բոտին
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: message,
                parse_mode: 'Markdown'
            })
        });

        if (response.ok) {
            // Եթե ընտրված է առցանց վճարում՝ վերահասցեավորում ենք Idram-ի վճարման էջ
            if (paymentMethod === 'online') {
                alert("Պատվերը գրանցվեց։ Այժմ Ձեզ կփոխանցենք վճարման էջ։");
                
                // Գեներացնում ենք Idram-ի արագ վճարման հղումը
                const idramUrl = `https://money.idram.am/pages/transfer_inter.aspx?json={"receiver":{"id":"${YOUR_IDRAM_ID}"},"amount":${total},"comment":"Order for ${userName}"}`;
                
                // Բացում ենք վճարման էջը
                window.location.href = idramUrl;
            } else {
                alert("Շնորհակալություն! Ձեր պատվերն ընդունված է, կվճարեք կանխիկ՝ ստանալիս։");
            }

            // Մաքրում ենք զամբյուղը
            cart = [];
            document.getElementById('user-name').value = '';
            document.getElementById('user-phone').value = '';
            savedPhone = "";
            paymentMethodSelect.value = 'cash';
            updateCartUI();
            cartPanel.classList.remove('open');
            
        } else {
            alert("Սխալ տեղի ունեցավ հաղորդագրությունն ուղարկելիս:");
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Կապի սխալ: Խնդրում ենք կրկին փորձել:");
    }
});