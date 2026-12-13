import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RealtimeService } from './realtime.service';

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: '*', credentials: true },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly realtimeService: RealtimeService,
  ) {}

  afterInit(server: Server) {
    this.realtimeService.setServer(server);
    this.logger.log('Socket.IO Gateway initialized on namespace: /realtime');
  }

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '') ||
        (client.handshake.query?.token as string);

      if (!token) {
        client.disconnect();
        return;
      }

      const secret =
        this.configService.get('JWT_ACCESS_SECRET') ||
        'medicare_super_secret_access_key_min32chars';
      const payload = this.jwtService.verify(token, { secret });

      if (!payload?.sub || !payload?.tenantId) {
        client.disconnect();
        return;
      }

      const tenantRoom = `tenant_${payload.tenantId}`;
      const userRoom = `user_${payload.sub}`;
      await client.join([tenantRoom, userRoom]);

      if (payload.storeId) {
        await client.join(`tenant_${payload.tenantId}_store_${payload.storeId}`);
      }

      client.emit('realtime:connected', {
        status: 'AUTHENTICATED',
        tenantId: payload.tenantId,
        storeId: payload.storeId,
        userId: payload.sub,
      });

      this.logger.log(`Client ${client.id} authenticated for tenant ${payload.tenantId}`);
    } catch (err: any) {
      this.logger.warn(`Client ${client.id} authentication failed: ${err?.message || 'unknown error'}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} disconnected from /realtime`);
  }
}
