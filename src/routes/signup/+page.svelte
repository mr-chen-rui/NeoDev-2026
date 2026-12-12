<script lang="ts">
	import { goto } from "$app/navigation";
	import { apiRequest, saveToken, type ApiUser } from "../../lib/backend-api";

	let name = $state("");
	let email = $state("");
	let password = $state("");
	let busy = $state(false);
	let error = $state("");

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = "";
		try {
			const { token } = await apiRequest<{
				user: ApiUser;
				token: string;
			}>(
				"/auth/register",
				{
					method: "POST",
					body: JSON.stringify({ name, email, password }),
				},
				null,
			);
			saveToken(token);
			await goto("/class/");
		} catch (cause) {
			error =
				cause instanceof Error
					? cause.message
					: "Account creation failed.";
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>Sign up - NeoLearn</title>
</svelte:head>

<main
	class="grid min-h-screen place-items-center bg-[var(--color-canvas)] px-4 py-10"
>
	<section
		class="w-full max-w-[420px] rounded-[16px] border border-[var(--color-border)] bg-white p-7 shadow-sm sm:p-9"
	>
		<a href="/" class="mb-7 flex items-center gap-3 no-underline">
			<img src="/icon.png" alt="" class="h-9 w-9 object-contain" />
			<span
				class="display-font text-[15px] font-extrabold tracking-[0.04em] text-[var(--color-palette-24312d)]"
			>
				NeoLearn
			</span>
		</a>
		<p
			class="mb-1 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--color-palette-78867e)]"
		>
			Get started
		</p>
		<h1
			class="display-font text-[27px] font-bold text-[var(--color-ink-strong)]"
		>
			Create your student account
		</h1>
		<p
			class="mt-2 text-[12px] leading-5 text-[var(--color-palette-718078)]"
		>
			Student accounts can join classes using an invitation code.
		</p>
		<form class="mt-6 space-y-4" onsubmit={submit}>
			<label
				class="block text-[11px] font-semibold text-[var(--color-palette-56645d)]"
			>
				Name
				<input
					bind:value={name}
					placeholder="Full name"
					autocomplete="name"
					maxlength="200"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-border)] px-3 py-2.5 text-[13px] outline-none focus:border-[var(--color-ink-mute)]"
				/>
			</label>
			<label
				class="block text-[11px] font-semibold text-[var(--color-palette-56645d)]"
			>
				Email
				<input
					bind:value={email}
					type="email"
					placeholder="you@school.edu"
					autocomplete="email"
					maxlength="320"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-border)] px-3 py-2.5 text-[13px] outline-none focus:border-[var(--color-ink-mute)]"
				/>
			</label>
			<label
				class="block text-[11px] font-semibold text-[var(--color-palette-56645d)]"
			>
				Password
				<input
					bind:value={password}
					type="password"
					placeholder="At least 12 characters"
					autocomplete="new-password"
					minlength="12"
					maxlength="72"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-border)] px-3 py-2.5 text-[13px] outline-none focus:border-[var(--color-ink-mute)]"
				/>
				<span
					class="mt-1 block font-normal text-[var(--color-ink-muted)]"
				>
					At least 12 characters.
				</span>
			</label>
			{#if error}<p
					class="rounded-md bg-[var(--color-palette-fff1ed)] px-3 py-2 text-[12px] text-[var(--color-palette-a94834)]"
					role="alert"
				>
					{error}
				</p>{/if}
			<button
				disabled={busy}
				class="w-full rounded-full bg-[var(--color-brand)] px-4 py-3 text-[12px] font-bold text-white hover:bg-[var(--color-brand-hover)] disabled:opacity-60"
			>
				{busy ? "Creating account…" : "Create account"}
			</button>
		</form>
		<p
			class="mt-5 text-center text-[12px] text-[var(--color-palette-718078)]"
		>
			Already have an account?
			<a
				class="font-semibold text-[var(--color-brand)] hover:underline"
				href="/login"
			>
				Sign in
			</a>
		</p>
	</section>
</main>
