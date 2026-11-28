function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function validateQuote(values, today) {
    const errors = {};

    if (!values.name.trim()) {
        errors.name = 'Add meg a neved!';
    }

    if (!values.email.trim()) {
        errors.email = 'Add meg az e-mail-címed!';
    } else if (!values.emailValid) {
        errors.email = 'Érvényes e-mail-címet adj meg!';
    }

    if (!values.purpose) {
        errors.purpose = 'Válaszd ki, mire használod majd a géped!';
    }

    if (!values.date) {
        errors.date = 'Válassz dátumot!';
    } else if (values.date < today) {
        errors.date = 'A dátum nem lehet korábbi a mai napnál!';
    }

    return errors;
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('quote-form');
        const name = document.getElementById('name');
        const email = document.getElementById('email');
        const date = document.getElementById('date');
        const purpose = document.getElementById('purpose-field');
        const result = document.getElementById('quote-result');
        const submitButton = document.getElementById('submit-quote');
        const fields = { name, email, purpose, date };
        const touchedFields = new Set();
        let hasSubmitted = false;

        date.min = localDateString();

        function showErrors(errors) {
            for (const fieldName of Object.keys(fields)) {
                const field = fields[fieldName];
                const message = hasSubmitted || touchedFields.has(fieldName)
                    ? errors[fieldName] || ''
                    : '';

                field.classList.toggle('invalid', Boolean(message));
                field.setAttribute('aria-invalid', String(Boolean(message)));
                document.getElementById(`${fieldName}-error`).textContent = message;
            }
        }

        function getErrors() {
            date.min = localDateString();

            return validateQuote({
                name: name.value,
                email: email.value,
                emailValid: email.validity.valid,
                purpose: form.querySelector('input[name="purpose"]:checked')?.value,
                date: date.value
            }, date.min);
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();

            if (submitButton.disabled) {
                return;
            }

            hasSubmitted = true;
            const errors = getErrors();
            showErrors(errors);
            result.hidden = true;

            const firstError = Object.keys(errors)[0];

            if (firstError) {
                const field = fields[firstError];
                (firstError === 'purpose' ? field.querySelector('input') : field).focus();
                return;
            }

            result.textContent = 'Minden rendben! Ez egy próbabeküldés volt, az adataidat nem küldtük el.';
            result.hidden = false;
        });

        function updateForm() {
            result.hidden = true;

            showErrors(getErrors());
        }

        form.addEventListener('focusout', function (event) {
            for (const fieldName of Object.keys(fields)) {
                const field = fields[fieldName];

                if (field.contains(event.target) && !field.contains(event.relatedTarget)) {
                    touchedFields.add(fieldName);
                    updateForm();
                    break;
                }
            }
        });

        form.addEventListener('input', updateForm);
        form.addEventListener('change', updateForm);

        form.addEventListener('reset', function () {
            hasSubmitted = false;
            touchedFields.clear();
            showErrors({});
            result.hidden = true;
            date.min = localDateString();
        });
    });
}
