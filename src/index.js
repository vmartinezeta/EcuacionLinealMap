class OperadorMate {
    constructor({ type }) {
        this.type = type;
    }

    isResta() {
        return this.type === '-';
    }

}

class ExpresionMate {
    constructor({ expPadre, expresion }) {
        this.expPadre = expPadre;
        this.expresion = expresion ?? new Set();
    }

    addOperador(type) {
        const array = Array.from(this.expresion);
        if (array.length === 0) throw new TypeError('Invalido: Debe comenzar con un termino.');
        const actual = array[array.length - 1];
        if (actual instanceof OperadorMate) {
            throw new TypeError('Invalido: Duplicar el operador');
        }
        this.expresion.add(new OperadorMate({ type }));
        return this;
    }

    addTermino(term) {
        const array = Array.from(this.expresion);
        if (array.length && !(array[array.length - 1] instanceof OperadorMate)) {
            throw new TypeError('Invalido: Agregar termino.');
        }
        this.expresion.add(term);
        return this;
    }

    addExpresion() {
        return new ExpresionMate(this);
    }

    returnExpresion() {
        if (!this.expPadre) throw new TypeError("Invalido: Es el padre de todos.")
        return this.expPadre;
    }

    validar() {
        const array = Array.from(this.expresion);
        if (array.length === 0 || array.length && array[array.length - 1] instanceof OperadorMate) {
            throw new TypeError("Invalido: Mal la estructura.");
        }
    }

    getExpresion() {
        return this.expresion;
    }

    newInstance() {
        return new ExpresionMate({
            expPadre: this.expPadre,
            expresion: this.expresion
        });
    }

}

class Termino {
    constructor({ coeficiente, variable, visibleSignoMas }) {
        this.coeficiente = coeficiente;
        this.variable = variable;
        this.visibleSignoMas = visibleSignoMas ?? true;
    }

    invertirSigno() {
        this.coeficiente *= -1;
    }

    static fromString(string) {
        const variable = string.replace(/\d+/g, "");
        let coeficiente = string.replace(/[a-z]+/g, "");
        const text = `${coeficiente}${variable}`;
        if (text !== string) {
            throw new TypeError("Invalido: El formato.")
        }
        coeficiente = coeficiente === '' ? 1 : +coeficiente;
        return new Termino({ coeficiente, variable });
    }

    addSignoMas() {
        if (this.visibleSignoMas && this.coeficiente > 0) return '+';
        return '';
    }

    addCoeficienteVariable() {
        if (this.coeficiente === 1) {
            return `${this.addSignoMas()}${this.variable}`;
        }
        return `${this.addSignoMas()}${this.coeficiente}${this.variable}`;
    }

    toString() {
        if (!this.variable || typeof this.variable === "boolean")
            return `${this.addSignoMas()}${this.coeficiente}`;
        return this.addCoeficienteVariable();
    }

    newInstance() {
        return new Termino({
            coeficiente: this.coeficiente,
            variable: this.variable,
            visibleSignoMas: this.visibleSignoMas
        });
    }
}

class EcuacionLineal {
    constructor({ ladoIzq, ladoDer, multivar, estaSignoIgual }) {
        this.ladoIzq = ladoIzq ?? new ExpresionMate({});
        this.ladoDer = ladoDer ?? new ExpresionMate({});
        this.lado = this.ladoIzq;
        this.multivar = multivar ?? false;
        this.estaSignoIgual = estaSignoIgual ?? false;
    }

    static fromString(expresion) {
        const expLimpia = expresion.replace(/\s+/g, "")
            .replace(/\+\+/, "+")
            .replace(/--/, "+")
            .replace(/-\+/, "-")
            .replace(/\+-/, "-");

        if (!/\w=\w/.test(expLimpia)) {
            throw new TypeError("Invalido: No es una ecuacion");
        }

        const regExp = /[\+-]?[^\+-]+/g;
        const lados = expLimpia.split("=");
        const ecuacion = new EcuacionLineal({});

        lados.forEach((lado, derecho) => {
            const terminos = lado.match(regExp) || [];
            let debeIrOperador = false;
            terminos.forEach(term => {
                if (debeIrOperador) {
                    if (/-[^\+-]+/.test(term)) {
                        ecuacion.addOperador('-');
                    } else {
                        ecuacion.addOperador('+');
                    }
                }
                const [coeficiente] = term.match(/\d+/g);
                if (!ecuacion.estaSignoIgual && derecho) {
                    ecuacion.addSignoIgual();
                }
                const variable = isNaN(term) ? term.replace(/[\+-]?\d+/g, "") : null;
                ecuacion.addTermino(new Termino({ coeficiente: +coeficiente, variable }));
                if (!debeIrOperador) debeIrOperador = true;
            });
        });

        return ecuacion;
    }

    isInstanceof(objeto, clase) {
        return objeto instanceof clase;
    }

    addOperador(string) {
        this.lado.addOperador(string);
    }

    addTermino(termino) {
        if (!this.isInstanceof(termino, Termino)) {
            throw new TypeError('Invalido:Argumento desconocido.');
        }
        this.lado.addTermino(termino);
        // this.habilitarMultivar();
        return this;
    }

    toggleLado() {
        this.validar();

        if (this.lado === this.ladoIzq) {
            this.lado = this.ladoDer;
        } else {
            this.lado = this.ladoIzq;
        }
    }

    habilitarMultivar() {
        const frecuencias = {};
        const array = [...Array.from(this.ladoIzq.getExpresion()), ...Array.from(this.ladoDer.getExpresion())].filter(element => element instanceof Termino);
        for (const term of array) {
            if (!frecuencias[term.variable]) {
                frecuencias[term.variable] = 1;
            } else {
                frecuencias[term.variable]++;
            }
        }

        if (Object.values(frecuencias).length > 1) {
            this.multivar = true;
        }
    }

    addSignoIgual() {
        if (this.estaSignoIgual) {
            throw new TypeError("Invalido: Duplicar signo igual.");
        }

        this.lado = this.ladoDer;
        this.estaSignoIgual = true;

        return this;
    }

    validar() {
        this.ladoIzq.validar();
        this.ladoDer.validar();
    }

    generarText(lado) {
        return Array.from(lado).reduce((text, term) => {
            term.visibleSignoMas = false;
            if (term instanceof OperadorMate) {
                return text + term.type;
            }
            return text + term.toString();
        }, '');
    }

    toString() {
        return `${this.generarText(new Set(this.ladoIzq.expresion))}=${this.generarText(new Set(this.ladoDer.expresion))}`;
    }

    newInstance() {
        return new EcuacionLineal({
            ladoIzq: this.ladoIzq,
            ladoDer: this.ladoDer,
            multivar: this.multivar,
            estaSignoIgual: this.estaSignoIgual
        });
    }

    eliminarTodoSignos() {
        this.ladoIzq = this.eliminarSignosOperacion(this.ladoIzq);
        this.ladoDer = this.eliminarSignosOperacion(this.ladoDer);
    }

    eliminarSignosOperacion(lado) {
        const expresion = new Set(Array.from(lado.expresion).map(element => element instanceof Termino ? element.newInstance() : element)
            .map((element, index, array) => {
                if (index === 0 || element instanceof OperadorMate) return element;
                const operador = array[index - 1];
                if (operador instanceof OperadorMate && operador.isResta()) {
                    element.invertirSigno();
                }
                return element;
            }).filter(element => element instanceof Termino));

        return new ExpresionMate({expresion});
    }

}

class EcuacionLinealStrategy {
    constructor(ecuacion, config = {}) {
        this.ecuacion = ecuacion;
        this.config = config;
        this.verbose = config.verbose || false;
    }

    resolver() {
        this.ecuacion.validar();
        const original = this.ecuacion.newInstance();    
        this.ecuacion.eliminarTodoSignos();

        let { ladoIzq, ladoDer } = this.ecuacion;

        const [izq, der] = this.transponer(ladoIzq.expresion, ladoDer.expresion);

        const totalIzq = izq.reduce((total, term) => total + term.coeficiente, 0);
        const totalDer = der.reduce((total, term) => total + term.coeficiente, 0);
        if (!totalIzq) {
            throw new TypeError("Invalido: No tiene solucion");
        }
        const cociente = totalDer / totalIzq;
        const { variable } = izq[0];
        const exp1 = new ExpresionMate({});
        exp1.addTermino(Termino.fromString(variable));
        const exp2 = new ExpresionMate({});
        exp2.addTermino(Termino.fromString(cociente.toString()));
        const final = new EcuacionLineal({ ladoIzq: exp1, ladoDer: exp2 });
        console.log(original.toString())
        console.log(final.toString());
    }

    transponer(ladoIzq, ladoDer) {
        this.transponerTermino("CONSTANTE", ladoIzq, ladoDer);
        this.transponerTermino("VARIABLE", ladoDer, ladoIzq);
        return [Array.from(ladoIzq.values()), Array.from(ladoDer.values())];
    }

    transponerTermino(tipo, origen, destino) {
        for (const term of origen) {
            if ((tipo === "CONSTANTE" && !term.variable) || (tipo === "VARIABLE" && term.variable)) {
                origen.delete(term);
                term.coeficiente *= -1;
                destino.add(term);
            }
        }
    }

}

class Calculadora {
    constructor(ecuacion) {
        this.ecuacion = ecuacion;
    }

    resolver() {
        if (this.ecuacion instanceof EcuacionLineal) {
            if (!this.ecuacion.multivar) {
                const resolver = new EcuacionLinealStrategy(this.ecuacion);
                resolver.resolver();
            } else {
                console.log(this.ecuacion)
            }
        }
    }
}

function main() {
    const ecuacion = EcuacionLineal.fromString("7x - 2x + 4 = 8 + 3x + 2");
    const calculadora = new Calculadora(ecuacion);
    calculadora.resolver();
}

main();