"""Animacoes pixel-art dos avatares (prototipo).

Cada estado (thinking, responding) e uma lista de quadros; cada quadro e uma lista de
patches (x, y, char). char '.' = apaga o pixel (mostra o tile ou o fundo).
Quadros vazios repetem a base (pausa).
"rm" = quadro estatico mostrado com prefers-reduced-motion (diferente do idle).
"""



def P(s):
    """'7,1=w 8,1=w' -> [(7,1,'w'), (8,1,'w')]"""
    out = []
    for tok in s.split():
        xy, c = tok.split("=")
        x, y = xy.split(",")
        out.append((int(x), int(y), c))
    return out


def shift_eyes(coords_from, coords_to, rows, char="g", clear="e"):
    s = " ".join(f"{x},{y}={clear}" for x, y in coords_from)
    s += " " + " ".join(f"{x},{y}={char}" for x, y in coords_to)
    return P(s)


ANIM = {
 "antena": {
  "thinking": [  # olhos olham pra esquerda, antena pisca branca
   [],
   P("4,6=g 6,6=e 8,6=g 10,6=e 4,7=g 6,7=e 8,7=g 10,7=e"),
   P("7,1=w 8,1=w"),
   [],
  ],
  "responding": [  # ondas de rádio saem da cabeça + LED do peito
   P("1,5=a 1,6=a 1,7=a 1,8=a 14,5=a 14,6=a 14,7=a 14,8=a 7,13=w 8,13=w"),
   P("1,5=a 1,6=a 1,7=a 1,8=a 14,5=a 14,6=a 14,7=a 14,8=a 0,6=a 0,7=a 15,6=a 15,7=a 7,13=w 8,13=w"),
   [],
   P("1,5=a 1,6=a 1,7=a 1,8=a 14,5=a 14,6=a 14,7=a 14,8=a 7,13=g 8,13=g"),
  ],
  "rm": {"thinking": 1, "responding": 1},
 },
 "visor": {
  "thinking": [  # brilho varre a faixa do visor
   P("5,6=w"),
   P("7,6=w 8,6=w"),
   P("10,6=w"),
   P("7,6=w 8,6=w"),
  ],
  "responding": [  # faixa pisca + luz do queixo
   P("5,6=w 6,6=w 7,6=w 8,6=w 9,6=w 10,6=w 7,11=w 8,11=w"),
   [],
   P("7,11=w 8,11=w"),
   [],
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "crt": {
  "thinking": [  # olhos piscam; linha de varredura passa na tela
   [],
   P("5,5=e 6,5=e 9,5=e 10,5=e 5,6=e 6,6=e 9,6=e 10,6=e"),
   [],
   P("3,7=s 4,7=s 5,7=s 6,7=s 7,7=s 8,7=s 9,7=s 10,7=s 11,7=s 12,7=s"),
  ],
  "responding": [  # boca abre e fecha
   [],
   P("7,8=g 8,8=g"),
   P("6,8=g 7,8=g 8,8=g 9,8=g 7,9=e 8,9=e"),
   P("7,8=g 8,8=g"),
  ],
  "rm": {"thinking": 3, "responding": 2},
 },
 "bolha": {
  "thinking": [  # olhos olham pro lado; propulsor pisca
   [],
   P("5,6=g 6,6=e 8,6=g 9,6=e 5,7=g 6,7=e 8,7=g 9,7=e"),
   P("7,13=w 8,13=w"),
   [],
  ],
  "responding": [  # sorriso abre e fecha
   [],
   P("6,9=g 9,9=g"),
   P("6,9=g 7,9=w 8,9=w 9,9=g"),
   P("6,9=g 9,9=g"),
  ],
  "rm": {"thinking": 1, "responding": 2},
 },
 "caixote": {
  "thinking": [  # olhos do visor olham pra esquerda, voltam, olham pra direita
   [],
   P("5,5=g 6,5=e 8,5=g 9,5=e"),
   [],
   P("7,5=g 6,5=e 10,5=g 9,5=e"),
  ],
  "responding": [  # faixa de baixo pisca como equalizador; olhos piscam
   P("6,10=w 7,10=w 8,10=w 9,10=w"),
   [],
   P("6,5=e 9,5=e"),
   P("7,10=w 8,10=w"),
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "esteira": {
  "thinking": [  # luz da antena pisca devagar; sensor da cabeca pisca
   [],
   P("7,1=w 8,1=w"),
   [],
   P("7,4=e 8,4=e"),
  ],
  "responding": [  # bloco escuro "rola" pelas rodas; olhos apagam e antena acende em ritmo de fala
   P("2,12=e 3,12=e 2,13=e 3,13=e 7,4=e 8,4=e 7,1=w 8,1=w"),
   P("6,12=e 7,12=e 6,13=e 7,13=e 7,1=w 8,1=w"),
   P("8,12=e 9,12=e 8,13=e 9,13=e 7,4=e 8,4=e"),
   P("12,12=e 13,12=e 12,13=e 13,13=e"),
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "drone": {
  "thinking": [  # helices alternam (giro): padrao xadrez troca de fase
   P("2,1=w 4,1=w 11,1=w 13,1=w"),
   P("1,1=w 3,1=w 5,1=w 10,1=w 12,1=w 14,1=w"),
   P("2,1=w 4,1=w 11,1=w 13,1=w"),
   P("1,1=w 3,1=w 5,1=w 10,1=w 12,1=w 14,1=w"),
  ],
  "responding": [  # olhos acendem e o jato de baixo pulsa
   P("6,7=w 6,8=w 9,7=w 9,8=w 7,10=w 8,10=w"),
   P("6,12=a 7,12=a 8,12=a 9,12=a"),
   P("6,7=w 6,8=w 9,7=w 9,8=w 7,12=a 8,12=a 7,13=a 8,13=a"),
   [],
  ],
  "rm": {"thinking": 0, "responding": 2},
 },
 "gatinho": {
  "thinking": [  # interior das orelhas acende alternado; depois olhos piscam
   P("3,2=w 4,3=w"),
   [],
   P("12,2=w 11,3=w"),
   P("5,7=e 6,7=e 9,7=e 10,7=e"),
  ],
  "responding": [  # boquinha abre e fecha (abaixo do visor)
   [],
   P("7,9=g 8,9=g"),
   P("6,9=g 7,9=g 8,9=g 9,9=g"),
   P("7,9=g 8,9=g"),
  ],
  "rm": {"thinking": 3, "responding": 2},
 },
 "sirene": {
  "thinking": [  # giroflex pulsa devagar
   [],
   P("6,2=w 7,2=w 8,2=w 9,2=w 7,3=w 8,3=w"),
   [],
   P("6,2=g 7,2=g 8,2=g 9,2=g"),
  ],
  "responding": [  # raios de alerta piscam
   P("1,1=. 14,1=. 2,2=. 13,2=. 1,4=. 14,4=."),
   [],
   P("1,1=. 14,1=. 2,2=. 13,2=. 1,4=. 14,4=."),
   [],
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "capsula": {
  "thinking": [  # olhos piscam; cinta pulsa
   [],
   P("6,5=e 9,5=e 6,6=e 9,6=e"),
   [],
   P("4,8=w 5,8=w 6,8=w 7,8=w 8,8=w 9,8=w 10,8=w 11,8=w"),
  ],
  "responding": [  # cinta pisca em ritmo de fala
   P("4,8=w 5,8=w 6,8=w 7,8=w 8,8=w 9,8=w 10,8=w 11,8=w"),
   [],
   P("7,10=w 8,10=w"),
   [],
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "satelite": {
  "thinking": [  # antena acende e manda ping em arcos; paineis piscam
   P("7,1=w 8,1=w"),
   P("7,1=w 8,1=w 6,0=a 9,0=a 5,1=a 10,1=a"),
   P("4,0=a 11,0=a 3,1=a 12,1=a"),
   P("7,7=e 8,7=e 2,5=w 2,6=w 2,7=w 2,8=w 2,9=w 13,5=w 13,6=w 13,7=w 13,8=w 13,9=w"),
  ],
  "responding": [  # paineis solares pulsam (listra vertical anda)
   P("2,5=w 2,6=w 13,5=w 13,6=w"),
   P("2,7=w 2,8=w 13,7=w 13,8=w"),
   P("2,9=w 13,9=w"),
   [],
  ],
  "rm": {"thinking": 1, "responding": 1},
 },
 "ciclope": {
  "thinking": [  # pupila 2x2 olha pra esquerda, o olho pisca, olha pra direita, pisca
   P("6,6=w 7,6=w 6,7=w 7,7=w 8,7=g"),
   P("6,6=e 7,6=e 8,6=e 9,6=e 6,8=e 7,8=e 8,8=e 9,8=e 7,7=g 8,7=g"),
   P("8,6=w 9,6=w 8,7=w 9,7=w 7,7=g"),
   P("6,6=e 7,6=e 8,6=e 9,6=e 6,8=e 7,8=e 8,8=e 9,8=e 7,7=g 8,7=g"),
  ],
  "responding": [  # olho pulsa (anel cresce/brilha)
   P("6,6=w 7,6=w 8,6=w 9,6=w 6,8=w 7,8=w 8,8=w 9,8=w"),
   [],
   P("7,7=g 8,7=g"),
   [],
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "caranguejo": {
  "thinking": [  # garras abrem e fecham devagar; olhos olham
   [],
   P("2,2=b 13,2=b"),
   [],
   P("2,2=b 13,2=b 5,8=g 6,8=e 9,8=g 10,8=e"),
  ],
  "responding": [  # olhos piscam rapido em ritmo de fala
   [],
   P("5,8=e 6,8=e 9,8=e 10,8=e"),
   [],
   P("5,8=w 6,8=w 9,8=w 10,8=w"),
  ],
  "rm": {"thinking": 1, "responding": 3},
 },
 "foguete": {
  "thinking": [  # janela acende (brilho no aro) e a chama aquece
   [],
   P("6,5=w 7,5=w 8,5=w 9,5=w 6,6=w 9,6=w 6,7=w 7,7=w 8,7=w 9,7=w"),
   [],
   P("7,14=w 8,14=w 7,15=a 8,15=a"),
  ],
  "responding": [  # chama tremula
   [],
   P("7,14=. 8,14=."),
   P("6,13=a 9,13=a"),
   P("7,14=. 8,14=. 6,13=a 9,13=a"),
  ],
  "rm": {"thinking": 1, "responding": 3},
 },
 "fone": {
  "thinking": [  # conchas do fone piscam alternadas
   P("2,5=w 2,6=w 2,7=w"),
   [],
   P("13,5=w 13,6=w 13,7=w"),
   [],
  ],
  "responding": [  # boca abre e fecha
   [],
   P("7,9=w 8,9=w"),
   P("6,9=g 9,9=g 7,9=w 8,9=w"),
   P("7,9=w 8,9=w"),
  ],
  "rm": {"thinking": 0, "responding": 2},
 },
 "engrenagem": {
  "thinking": [  # olhos piscam; depois ficam brancos
   [],
   P("6,6=e 9,6=e 6,7=e 9,7=e"),
   [],
   P("6,6=w 9,6=w 6,7=w 9,7=w"),
  ],
  "responding": [  # display do rosto vira equalizador (barras brancas na tela escura)
   P("6,6=w 9,6=w 6,7=w 9,7=w 5,8=w 7,8=w 9,8=w"),
   P("6,8=w 8,8=w 10,8=w"),
   P("6,6=w 9,6=w 6,7=w 9,7=w 5,8=w 6,8=w 9,8=w 10,8=w"),
   P("7,8=w 8,8=w"),
  ],
  "rm": {"thinking": 3, "responding": 0},
 },
}

ANIM.update({
 "grafico": {
  "thinking": [
   P("6,4=e 6,5=e 4,4=g 4,5=g 10,4=e 10,5=e 8,4=g 8,5=g"),
   [],
   P("5,4=e 6,4=e 5,5=e 6,5=e 9,4=e 10,4=e 9,5=e 10,5=e"),
   [],
  ],
  "responding": [
   P("7,10=w 8,10=w"),
   P("3,11=w 4,11=w 7,10=w 8,10=w 7,11=w 8,11=w 11,11=w 12,11=w 3,12=w 4,12=w 7,12=w 8,12=w 11,12=w 12,12=w"),
   P("3,11=w 4,11=w 11,11=w 12,11=w 3,12=w 4,12=w 11,12=w 12,12=w"),
   [],
  ],
  "rm": {"thinking": 2, "responding": 1},
 },
 "farol": {
  "thinking": [
   [],
   P("7,1=w 8,1=w 6,3=w 7,3=w 8,3=w 9,3=w"),
   [],
   P("5,7=e 6,7=e 9,7=e 10,7=e 5,8=e 6,8=e 9,8=e 10,8=e"),
  ],
  "responding": [
   P("7,1=w 8,1=w 6,3=w 7,3=w 8,3=w 9,3=w"),
   [],
   P("7,1=w 8,1=w 5,7=w 6,7=w 9,7=w 10,7=w 5,8=w 6,8=w 9,8=w 10,8=w"),
   P("6,3=w 7,3=w 8,3=w 9,3=w"),
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "nodo": {
  "thinking": [
   [],
   P("4,4=e 5,4=e 10,4=e 11,4=e"),
   [],
   P("4,4=w 5,4=w 10,4=w 11,4=w"),
  ],
  "responding": [
   P("3,8=w 4,8=w 5,8=w 6,8=w 7,8=w 8,8=w 9,8=w 10,8=w 11,8=w 12,8=w"),
   [],
   P("3,8=g 4,8=g 5,8=g 6,8=g 7,8=g 8,8=g 9,8=g 10,8=g 11,8=g 12,8=g"),
   [],
  ],
  "rm": {"thinking": 1, "responding": 0},
 },
 "ramo": {
  "thinking": [
   P("6,5=e 6,6=e 4,5=g 4,6=g 10,5=e 10,6=e 8,5=g 8,6=g"),
   [],
   P("5,5=e 6,5=e 5,6=e 6,6=e 9,5=e 10,5=e 9,6=e 10,6=e"),
   [],
  ],
  "responding": [
   P("7,10=w 8,10=w"),
   P("5,11=w 7,11=w 8,11=w 10,11=w"),
   P("4,12=w 5,12=w 6,12=w 9,12=w 10,12=w 11,12=w"),
   P("7,10=w 8,10=w 5,11=w 7,11=w 8,11=w 10,11=w 4,12=w 5,12=w 6,12=w 9,12=w 10,12=w 11,12=w"),
  ],
  "rm": {"thinking": 2, "responding": 3},
 },
 "trilho": {
  "thinking": [
   [],
   P("7,1=w 8,1=w"),
   [],
   P("5,5=e 6,5=e 9,5=e 10,5=e 5,6=e 6,6=e 9,6=e 10,6=e"),
  ],
  "responding": [
   P("2,12=w"),
   P("7,12=w 8,12=w"),
   P("13,12=w"),
   P("2,12=w 7,12=w 8,12=w 13,12=w"),
  ],
  "rm": {"thinking": 1, "responding": 3},
 },
})
