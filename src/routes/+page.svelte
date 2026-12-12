<svelte:head>
	<title>D2L but better - NEOLEARN</title>
</svelte:head>
<div class="bg-[#f7f8f7] min-h-screen m-0 pt-20 px-8">
	<main class="max-w-[64rem] mx-auto text-[">
		<p class="">recommended by 100% of the students we interviewed!</p>
		<hr class="">
		<h1 class="text-7xl font-extrabold bg-transparent my-4">NEOLEARN</h1>
		<hr>
		<p class="">We made D2L and Google Classroom but <b>BETTER</b></p>
		<div class="flex gap-8 mt-8 align-middle">
			<a class="p-3" href="/signup">sign up!</a>
			<a class="p-3" href="/login">log in →</a>
		</div>
	</main>
	<div class="footer">
		<hr>
		Copyright 2026 David Huang, Ryan Xie, Andy Xie, Ian Shen, Kenneth Wu, Aradhya Gupta
		<br>
		Made for NeoDev 2026.
	</div>
</div>

<style scoped>
div{
	display: grid;
	grid-template-rows: 1fr auto;
	grid-template-columns: 1fr;
}
.footer{
	color: val(--color-ink-muted);
}
h1{
	background: -webkit-linear-gradient(top left, #407260, #26342d);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  	background-clip: text;

}
main{
	width: 100%;
}
b{
	color: #407260;
}
a{
	color: #26342d;
	width: fit-content;
	transition: color 0.5s underline 0.5s;
	text-decoration: underline rgba(0,0,0,0);
}
a:hover{
	color: #407260;
	text-decoration: underline rgba(0,0,0,1);
}
</style>