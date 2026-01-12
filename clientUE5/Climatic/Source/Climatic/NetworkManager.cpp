#include "NetworkManager.h"
#include "MessageParser.h"
#include "WebSocketsModule.h"
#include "IWebSocket.h"

ANetworkManager* ANetworkManager::Instance = nullptr;

ANetworkManager::ANetworkManager()
{
	PrimaryActorTick.bCanEverTick = false;
}

void ANetworkManager::BeginPlay()
{
	Super::BeginPlay();
	Instance = this;
	Connect();
}

void ANetworkManager::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	Disconnect();
	Instance = nullptr;
	Super::EndPlay(EndPlayReason);
}

void ANetworkManager::Connect()
{
	if (WebSocket.IsValid() && WebSocket->IsConnected()) return;

	FModuleManager::Get().LoadModuleChecked<FWebSocketsModule>(TEXT("WebSockets"));

	FString Protocol = bSecure ? TEXT("wss") : TEXT("ws");
	FString Url = FString::Printf(TEXT("%s://%s:%d"), *Protocol, *Host, Port);
	UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Connecting to %s..."), *Url);

	WebSocket = FWebSocketsModule::Get().CreateWebSocket(Url, TEXT(""));
	WebSocket->OnConnected().AddUObject(this, &ANetworkManager::HandleConnected);
	WebSocket->OnConnectionError().AddUObject(this, &ANetworkManager::HandleConnectionError);
	WebSocket->OnClosed().AddUObject(this, &ANetworkManager::HandleClosed);
	WebSocket->OnBinaryMessage().AddUObject(this, &ANetworkManager::HandleBinaryMessage);
	WebSocket->Connect();
}

void ANetworkManager::Disconnect()
{
	if (WebSocket.IsValid())
	{
		WebSocket->Close();
		WebSocket.Reset();
	}
}

void ANetworkManager::JoinLobby(int32 LobbyId)
{
	UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Joining lobby %d"), LobbyId);
	TArray<uint8> Data = FMessageParser::EncodeJoinLobby(LobbyId);
	SendBinaryMessage(EMessageType::JOIN_LOBBY, Data);
}

bool ANetworkManager::IsConnected() const
{
	return WebSocket.IsValid() && WebSocket->IsConnected();
}

void ANetworkManager::SendBinaryMessage(int32 Type, const TArray<uint8>& Data)
{
	if (!IsConnected()) return;
	TArray<uint8> Packet = FMessageParser::EncodeMessage(Type, Data);
	WebSocket->Send(Packet.GetData(), Packet.Num(), true);
}

void ANetworkManager::HandleConnected()
{
	UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Connected!"));
	OnConnected.Broadcast();
}

void ANetworkManager::HandleConnectionError(const FString& Error)
{
	UE_LOG(LogTemp, Error, TEXT("[NetworkManager] Error: %s"), *Error);
}

void ANetworkManager::HandleClosed(int32 StatusCode, const FString& Reason, bool bWasClean)
{
	UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Disconnected"));
	OnDisconnected.Broadcast();
}

void ANetworkManager::HandleBinaryMessage(const void* Data, SIZE_T Size, bool bIsLastFragment)
{
	TArray<uint8> Buffer;
	Buffer.SetNumUninitialized(Size);
	FMemory::Memcpy(Buffer.GetData(), Data, Size);
	ProcessMessage(Buffer);
}

void ANetworkManager::ProcessMessage(const TArray<uint8>& Buffer)
{
	int32 Type, Size;
	TArray<uint8> Data;
	if (!FMessageParser::DecodeMessage(Buffer, Type, Size, Data)) return;

	UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Received type %d (%d bytes)"), Type, Size);

	if (Type == EMessageType::S2C_BATCH && Data.Num() > 0)
	{
		int32 PacketType;
		TArray<TArray<uint8>> Packets;
		if (FMessageParser::ParseBatchPacket(Data, PacketType, Packets))
		{
			UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Batch decoded: Type %d, Count %d"), PacketType, Packets.Num());
			for (const TArray<uint8>& Packet : Packets)
			{
				ProcessPacket(PacketType, Packet);
			}
		}
		else
		{
			UE_LOG(LogTemp, Warning, TEXT("[NetworkManager] Failed to parse Batch packet!"));
		}
	}
	else
	{
		ProcessPacket(Type, Data);
	}
}

void ANetworkManager::ProcessPacket(int32 Type, const TArray<uint8>& Data)
{
	switch (Type)
	{
	case EMessageType::S2C_LOBBY_LIST:
		if (Data.Num() > 0)
		{
			TArray<FLobbyInfo> Lobbies = FMessageParser::ParseLobbyList(Data);
			UE_LOG(LogTemp, Log, TEXT("[NetworkManager] %d lobbies received"), Lobbies.Num());
			OnLobbyListReceived.Broadcast(Lobbies);
			if (Lobbies.Num() > 0) JoinLobby(Lobbies[0].Id);
		}
		break;
	case EMessageType::S2C_LOBBY_JOINED:
		if (Data.Num() > 0)
		{
			FPacketLobbyJoined Response = FMessageParser::ParseLobbyJoined(Data);
			UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Joined lobby %d"), Response.LobbyId);
			OnLobbyJoined.Broadcast(Response);
		}
		break;
	case EMessageType::S2C_ENTITY_CREATE:
		if (Data.Num() > 0)
		{
			FEntityState Entity = FMessageParser::ParseEntityState(Data);
			UE_LOG(LogTemp, Log, TEXT("[NetworkManager] Entity created: %d"), Entity.Id);
			OnEntityCreated.Broadcast(Entity);
		}
		break;
	case EMessageType::S2C_ENTITY_UPDATE:
		if (Data.Num() > 0) OnEntityUpdated.Broadcast(FMessageParser::ParseEntityState(Data));
		break;
	case EMessageType::S2C_ENTITY_DELETE:
		if (Data.Num() > 0) OnEntityDeleted.Broadcast(FMessageParser::ParseEntityDelete(Data));
		break;
	case EMessageType::S2C_ENTITY_MOVE:
		if (Data.Num() > 0) OnEntityMoved.Broadcast(FMessageParser::ParseEntityMove(Data));
		break;
	}
}
