# Página de Cadastro (apps/web)

## Intenção
Criar `/cadastro` conforme o Figma (arquivo `0KzBr5xcXQObbJ2H9mWNf0`; desktop `155:3469`, tablet `155:3344`, celular `155:3220`), reaproveitando o que o login já criou, e corrigir as diferenças entre o implementado e o layout (login: `155:3785`, `155:3661`, `155:3537`).

## Objetivos
- `SignupPage` sobre o `AuthTemplate`, com `SignupForm` (Nome, Email, Senha, Lembrar-me, "Cadastrar"), `SocialLogin` e `AuthRedirect` ("Já tem conta? Faça seu login!").
- Ajustes compartilhados: símbolos translúcidos de fundo; banner acima do formulário em celular e tablet; título de 26px nessas telas; 8px entre rótulo e campo; 24px entre os botões sociais.

## Fora do escopo
Autenticação real, chamadas à API, a página "Esqueci a senha".

## Restrições
Convenções do CLAUDE.md (Atomic Design, Tailwind, teste junto de cada componente, imagens em `public/`). Assets vêm do Figma, sem redesenho.

## Abordagens
- **Estender os componentes atuais (escolhida):** reuso total, e os ajustes valem para as duas telas.
- **Página separada com layout próprio:** evita mexer no login, mas duplica código e contraria o reuso pedido.

## Decisões
- `AuthRedirect` ganha a variação em linha (empilhada no celular); o login segue centralizado.
- Banners exportados do Figma com o logo embutido, um por tamanho de tela (`<picture>`).
- Validação: campos obrigatórios e formato de email; o envio registra no console, sem a senha.

## A critério de quem implementa
Nomes de props, breakpoints e posicionamento dos símbolos.
