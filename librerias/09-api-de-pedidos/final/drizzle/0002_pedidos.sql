CREATE TABLE `lineas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pedidoId` integer NOT NULL,
	`productoId` text NOT NULL,
	`cantidad` integer NOT NULL,
	`precio` integer NOT NULL,
	FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `pedidos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuarioId` integer NOT NULL,
	`total` integer NOT NULL,
	`creado` integer NOT NULL,
	FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
