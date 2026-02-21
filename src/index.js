class EcuacionLineal {
    constructor() {
        this.ladoIzq = new Map();
        this.ladoDer = new Map();
        this.lado = this.ladoIzq;
        this.id = 0;
        this.multivar = false;
    }

    static fromString(expresion) {
        const expLimpia = expresion.replace(/\s+/g, "")
        .replace(/\+\+/, "+")
        .replace(/--/, "+")
        .replace(/-\+/, "-")
        .replace(/\+-/, "-");

        if (!/\w=\w/.test(expLimpia)) {
            throw new TypeError("No es una ecuacion");
        }

        const regExp = /[\+-]?[^\+-]+/g;
        const lados = expLimpia.split("=");
        const ec = new EcuacionLineal();
        let estaSignoIgual = false;
        lados.forEach((lado, derecho) => {    
            const terminos = lado.match(regExp) || [];
            terminos.forEach(term => {
                const [value] = term.match(/[\+-]?\d+/g);
                if (!estaSignoIgual && derecho) {
                    estaSignoIgual = true;
                    ec.addSignoIgual();
                }
                const variable = isNaN(term) ? term.replace(/[\+-]?\d+/g, "") : null;
                ec.addNumero(value, variable);
            });
        });

        return ec;
    }

    addNumero(numero, variable) {
        const termino = {numero, variable};
        this.lado.set(++this.id, termino);
        this.habilitarMultivar();
        return this;
    }

    habilitarMultivar() {
        const frecuencias = {};
        const array = [...this.ladoIzq.values(), ...this.ladoDer.values()].filter(term => term.variable)

        for(const term of array) {
            if (!frecuencias[term.variable]) {
                frecuencias[term.variable] = 1;
            } else {
                frecuencias[term.variable]++;
            }
        }
        if (Object.entries(frecuencias).length > 1) {
            this.multivar = true;
        }
    }

    addSignoIgual() {
        if (this.lado === this.ladoDer) {
            throw new TypeError("Invalido duplicar signo igual");
        }
        this.lado = this.ladoDer;
        return this;
    }

    validar() {
        if (this.ladoIzq.size === 0 || this.ladoDer.size===0) {
            throw new TypeError("Mal la estructura");
        }
    }
}


function crearEcuacion(expresion) {
    if (expresion) {
        return EcuacionLineal.fromString(expresion);
    }
    return new EcuacionLineal();
}

try {    
    const ecuacion = crearEcuacion("2x - -4 = 10 + 3x");
    ecuacion.validar();
    console.log(ecuacion);
} catch (error) {
    console.log(error.message);
}