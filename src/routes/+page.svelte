<svelte:head>
	<title>NEOLEARN</title>
</svelte:head>
<div class="bg-[#f7f8f7] min-h-screen m-0 pt-20 px-8 flex flex-col">
	<main class="max-w-[100rem] mx-auto mt-[6rem] flex flex-col">
		<p class="text-(--color-brand) text-center">
			By students. For students.
		</p>
		<h1 class="text-center">
			Learning, <strong>reformed.</strong>
		</h1>
		<p class="text-center">
			We built a learning management service (LMS) that rivals the best.
		</p>
		<div class="flex gap-8 mt-8 items-center justify-center">
			<a
				class="px-7 py-3 bg-(--color-brand) hover:bg-(--color-brand-hover) text-[1.15rem] text-white rounded-3xl transition duration-200"
				href="/signup"
			>
				sign up!
			</a>
			<a
				class="self-center text-[1.15rem] hover:text-(--color-brand-hover)"
				href="/login"
			>
				log in →
			</a>
		</div>
		<div class="grid grid-cols-3 gap-6 mt-24">
			<div class="py-8 px-10 border border-(--color-border) rounded-2xl">
				<h2>The problem</h2>
				<p>
					As high school students, most of our courses rely on
					platforms like D2L or Google Classroom. We realized that
					there are various problems with the two - and we're not
					along on this either. Hundreds share our opinion online, and
					those don't include those who are disatisfied with the
					platforms but don't want to speak up. The highly
					unintuitiveness of D2L and the bloated UI makes it highly
					unusable, and Google Classroom's philosophy is teacher
					oriented, letting the teacher control virtually everything
					there is to control, which should be the other way around -
					since the success of the student is the objective.
				</p>
			</div>
			<div class="py-8 px-10 border border-(--color-border) rounded-2xl">
				<h2>Status</h2>
				<p>
					As highschool students, we don't have the budget or the time
					to create a platform as feature-rich and mature as D2L or
					alternatives, but we can try to fix what we can. This
					website is currently much of a demo of what it can become.
				</p>
			</div>
			<div class="py-8 px-10 border border-(--color-border) rounded-2xl">
				<h2>Design Philosophy</h2>
				<p>
					Our design philosophy is <strong>student oriented</strong>.
					That means the student should have access to everything
					needed to succeed. A problem with most modern platforms, is
					that they care too much about making money. However, if
					there is no user to serve, the company is worthless. If the
					user can't navigate our platform, what is the point anyways?
					That is why we aim for minimalism.
				</p>

				<p class="mt-4">
					We try to include everyone. That means the UI should be
					minimal - something that a 4th grader should understand at
					first glance. Not every feature, but they would be able to
					process what they are reading instead of being overwelmed
					with buttons, links, and banners.
				</p>
			</div>
		</div>
	</main>
	<footer
		class="text-sm mt-30 pt-3 border-t-(--color-border) border-t text-(--color-ink-muted) min-w-240 mb-2 flex justify-between self-center"
	>
		<div class="text-sm">
			Copyright 2026 David Huang, Ryan Xie, Andy Xie, Ian Shen, Kenneth
			Wu, Aradhya Gupta
			<br />
			Made for NeoDev 2026.
		</div>
		<a href="https://github.com/mr-chen-rui/NeoDev-2026">Github➚</a>
	</footer>
</div>

<!--text-8xl font-extrabold bg-transparent my-7-->

<style scoped>
	h1 {
		font-size: 5rem;
		background: -webkit-linear-gradient(
			var(--color-brand-ink),
			var(--color-brand)
		);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
	}
	h2 {
		margin-top: 2rem;
		margin-bottom: 1.5rem;
		font-size: 2.5rem;
		font-weight: 600;
	}

	h3 {
		margin-top: 1.8rem;
		margin-bottom: 1rem;
		font-size: 2rem;
	}

	p {
		font-size: 1.15rem;
	}
</style>
