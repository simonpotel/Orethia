// gestionnaire de connexion websocket au serveur

#include "Network/NetworkManager.h"
#include "Network/MessageParser.h"
#include "Game/EntityManager.h"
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
	
	// spawn automatique de l'entity manager
	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	EntityManager = GetWorld()->SpawnActor<AEntityManager>(AEntityManager::StaticClass(), FVector::ZeroVector, FRotator::ZeroRotator, Params);
	
	Connect();
}

void ANetworkManager::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	Disconnect();
	
	if (EntityManager)
	{
		EntityManager->Destroy();
		EntityManager = nullptr;
	}
	
	Instance = nullptr;
	Super::EndPlay(EndPlayReason);
}

void ANetworkManager::Connect()
{
	if (WebSocket.IsValid() && WebSocket->IsConnected()) return;

	FModuleManager::Get().LoadModuleChecked<FWebSocketsModule>(TEXT("WebSockets"));

	// construction de l'url (ws:// ou wss://)
	FString Protocol = bSecure ? TEXT("wss") : TEXT("ws");
	FString Url = FString::Printf(TEXT("%s://%s:%d"), *Protocol, *Host, Port);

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
	OnConnected.Broadcast();
}

void ANetworkManager::HandleConnectionError(const FString& Error)
{
	UE_LOG(LogTemp, Error, TEXT("[network] erreur de connexion: %s"), *Error);
}

void ANetworkManager::HandleClosed(int32 StatusCode, const FString& Reason, bool bWasClean)
{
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

	// traitement des batch (plusieurs packets du même type)
	if (Type == EMessageType::S2C_BATCH && Data.Num() > 0)
	{
		int32 PacketType;
		TArray<TArray<uint8>> Packets;
		if (FMessageParser::ParseBatchPacket(Data, PacketType, Packets))
		{
			for (const TArray<uint8>& Packet : Packets)
			{
				ProcessPacket(PacketType, Packet);
			}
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
			OnLobbyListReceived.Broadcast(Lobbies);
			// auto-join premier lobby
			if (Lobbies.Num() > 0) JoinLobby(Lobbies[0].Id);
		}
		break;
		
	case EMessageType::S2C_LOBBY_JOINED:
		if (Data.Num() > 0)
		{
			OnLobbyJoined.Broadcast(FMessageParser::ParseLobbyJoined(Data));
		}
		break;
		
	case EMessageType::S2C_ENTITY_CREATE:
		if (Data.Num() > 0)
		{
			OnEntityCreated.Broadcast(FMessageParser::ParseEntityState(Data));
		}
		break;
		
	case EMessageType::S2C_ENTITY_UPDATE:
		if (Data.Num() > 0)
		{
			OnEntityUpdated.Broadcast(FMessageParser::ParseEntityState(Data));
		}
		break;
		
	case EMessageType::S2C_ENTITY_DELETE:
		if (Data.Num() > 0)
		{
			OnEntityDeleted.Broadcast(FMessageParser::ParseEntityDelete(Data));
		}
		break;
		
	case EMessageType::S2C_ENTITY_MOVE:
		if (Data.Num() > 0)
		{
			OnEntityMoved.Broadcast(FMessageParser::ParseEntityMove(Data));
		}
		break;
	}
}
