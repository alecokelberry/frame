export default {
	fetch(): Response {
		return new Response("Hello from Frame");
	},
} satisfies ExportedHandler;
