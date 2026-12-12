<script lang="ts">
	let { onLogin }: { onLogin: (email: string, password: string) => Promise<void> } = $props();
	let email = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = '';
		try {
			await onLogin(email.trim(), password);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Sign in failed.';
		} finally {
			busy = false;
		}
	}
</script>

<main class="grid min-h-screen place-items-center bg-[#f7f8f7] px-4 py-10">
	<section class="w-full max-w-[420px] rounded-[16px] border border-[#e1e7e2] bg-white p-7 shadow-sm sm:p-9">
		<div class="mb-7 flex items-center gap-3">
			<span class="grid h-10 w-10 place-items-center rounded-[11px] bg-[#286c5d] text-[16px] font-bold text-white">n.</span>
			<span class="display-font text-[15px] font-extrabold tracking-[0.04em] text-[#24312d]">NEOLEARN</span>
		</div>
		<p class="mb-1 text-[10px] font-bold uppercase tracking-[0.13em] text-[#78867e]">Welcome back</p>
		<h1 class="display-font text-[27px] font-bold text-[#26342d]">Sign in to your classroom</h1>
		<form class="mt-6 space-y-4" onsubmit={submit}>
			<label class="block text-[11px] font-semibold text-[#56645d]">
				Email
				<input bind:value={email} type="email" autocomplete="username" required class="mt-1.5 block w-full rounded-md border border-[#dfe5e0] px-3 py-2.5 text-[13px] outline-none focus:border-[#57927e]" />
			</label>
			<label class="block text-[11px] font-semibold text-[#56645d]">
				Password
				<input bind:value={password} type="password" autocomplete="current-password" required class="mt-1.5 block w-full rounded-md border border-[#dfe5e0] px-3 py-2.5 text-[13px] outline-none focus:border-[#57927e]" />
			</label>
			{#if error}<p class="rounded-md bg-[#fff1ed] px-3 py-2 text-[12px] text-[#a94834]" role="alert">{error}</p>{/if}
			<button disabled={busy} class="w-full rounded-full bg-[#286c5d] px-4 py-3 text-[12px] font-bold text-white hover:bg-[#205b4f] disabled:opacity-60">
				{busy ? 'Signing in…' : 'Sign in'}
			</button>
		</form>
	</section>
</main>
