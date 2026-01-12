#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "MessageTypes.h"
#include "IWebSocket.h"
#include "NetworkManager.generated.h"

class AEntityManager;

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FOnNetworkConnected);
DECLARE_DYNAMIC_MULTICAST_DELEGATE(FOnNetworkDisconnected);

UCLASS()
class CLIMATIC_API ANetworkManager : public AActor
{
	GENERATED_BODY()

public:
	ANetworkManager();

	static ANetworkManager* Instance;

	UPROPERTY(EditAnywhere, Category = "Network")
	FString Host = TEXT("localhost");

	UPROPERTY(EditAnywhere, Category = "Network")
	int32 Port = 3041;

	UPROPERTY(EditAnywhere, Category = "Network")
	bool bSecure = false;

	UPROPERTY(BlueprintAssignable, Category = "Network")
	FOnNetworkConnected OnConnected;

	UPROPERTY(BlueprintAssignable, Category = "Network")
	FOnNetworkDisconnected OnDisconnected;

	UFUNCTION(BlueprintCallable, Category = "Network")
	void Connect();

	UFUNCTION(BlueprintCallable, Category = "Network")
	void Disconnect();

	UFUNCTION(BlueprintCallable, Category = "Network")
	void JoinLobby(int32 LobbyId);

	UFUNCTION(BlueprintPure, Category = "Network")
	bool IsConnected() const;

	// C++ Delegates
	TMulticastDelegate<void(const TArray<FLobbyInfo>&)> OnLobbyListReceived;
	TMulticastDelegate<void(const FPacketLobbyJoined&)> OnLobbyJoined;
	TMulticastDelegate<void(const FEntityState&)> OnEntityCreated;
	TMulticastDelegate<void(const FEntityState&)> OnEntityUpdated;
	TMulticastDelegate<void(int32)> OnEntityDeleted;
	TMulticastDelegate<void(const FPacketEntityMove&)> OnEntityMoved;

protected:
	virtual void BeginPlay() override;
	virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

private:
	TSharedPtr<IWebSocket> WebSocket;
	
	UPROPERTY()
	AEntityManager* EntityManager;

	void HandleConnected();
	void HandleConnectionError(const FString& Error);
	void HandleClosed(int32 StatusCode, const FString& Reason, bool bWasClean);
	void HandleBinaryMessage(const void* Data, SIZE_T Size, bool bIsLastFragment);
	
	void ProcessMessage(const TArray<uint8>& Buffer);
	void ProcessPacket(int32 Type, const TArray<uint8>& Data);
	void SendBinaryMessage(int32 Type, const TArray<uint8>& Data);
};
